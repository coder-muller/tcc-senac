"use client"

import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { banAdminUser } from "@/server/admin/ban-admin-user"
import { deleteAdminUser } from "@/server/admin/delete-admin-user"
import { getAdminUsers } from "@/server/admin/get-admin-users"
import { renewAdminUserTrial } from "@/server/admin/renew-admin-user-trial"
import { revokeAdminUserSessions } from "@/server/admin/revoke-admin-user-sessions"
import { unbanAdminUser } from "@/server/admin/unban-admin-user"
import { unverifyAdminUser } from "@/server/admin/unverify-admin-user"
import { verifyAdminUser } from "@/server/admin/verify-admin-user"
import type {
  AdminUserIdInput,
  AdminUserListItem,
  PaginatedAdminResult,
} from "@/server/admin/admin-schema"
import { useInfiniteList } from "@/hooks/use-infinite-list"
import { LIST_PAGE_SIZE, nextPageFromTotal } from "@/lib/list-page"

/** What the selection toolbar can do to many users at once. */
export type AdminUsersBulkAction = "ban" | "unban" | "revoke" | "delete"

const bulkActions = {
  ban: banAdminUser,
  unban: unbanAdminUser,
  revoke: revokeAdminUserSessions,
  delete: deleteAdminUser,
} as const

const SEARCH_DEBOUNCE_MS = 300

export const adminUsersKeys = {
  all: ["admin-users"] as const,
  lists: () => ["admin-users", "list"] as const,
  list: (params: { search: string; unverifiedOnly: boolean }) =>
    ["admin-users", "list", params] as const,
}

type AdminUsersPage = PaginatedAdminResult<AdminUserListItem> & {
  page: number
  limit: number
}

const selectUsers = (page: AdminUsersPage) => page.data
const getUserId = (user: AdminUserListItem) => user.id

function parseSearch(value: string | null): string {
  return value?.trim() ?? ""
}

export function useAdminUsers() {
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()

  const search = parseSearch(searchParams.get("q"))
  const unverifiedOnly = searchParams.get("status") === "unverified"

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  function replaceListParams(next: { q?: string; unverifiedOnly?: boolean }) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextUnverifiedOnly = next.unverifiedOnly ?? unverifiedOnly

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    if (nextUnverifiedOnly) params.set("status", "unverified")
    else params.delete("status")

    // Old paged links: the list no longer reads it.
    params.delete("page")

    const url = new URL(window.location.href)
    url.search = params.toString()
    window.history.replaceState(null, "", url)
  }

  const replaceListParamsRef = useRef(replaceListParams)

  useEffect(() => {
    replaceListParamsRef.current = replaceListParams
  })

  useEffect(() => {
    if (searchInput === search) return

    if (searchInput === "") {
      replaceListParams({ q: "" })
      return
    }

    const timeoutId = window.setTimeout(() => {
      // Through the ref: a filter picked while the timer ran must not be
      // undone by the snapshot this effect closed over.
      replaceListParamsRef.current({ q: searchInput.trim() })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce only on searchInput
  }, [searchInput])

  const {
    query,
    rows: users,
    first,
    total,
  } = useInfiniteList<AdminUsersPage, AdminUserListItem>({
    queryKey: adminUsersKeys.list({ search, unverifiedOnly }),
    fetchPage: async (page) => {
      const response = await getAdminUsers({
        search,
        page,
        limit: LIST_PAGE_SIZE,
        verification: unverifiedOnly ? "unverified" : "all",
      })

      return "error" in response
        ? response
        : { ...response, page, limit: LIST_PAGE_SIZE }
    },
    getNextPageParam: nextPageFromTotal,
    select: selectUsers,
    getId: getUserId,
  })

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: adminUsersKeys.lists() })
  }

  const banUserMutation = useMutation({
    mutationFn: async (input: AdminUserIdInput) => {
      const response = await banAdminUser(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidate,
  })

  const unbanUserMutation = useMutation({
    mutationFn: async (input: AdminUserIdInput) => {
      const response = await unbanAdminUser(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidate,
  })

  const verifyUserMutation = useMutation({
    mutationFn: async (input: AdminUserIdInput) => {
      const response = await verifyAdminUser(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidate,
  })

  const unverifyUserMutation = useMutation({
    mutationFn: async (input: AdminUserIdInput) => {
      const response = await unverifyAdminUser(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidate,
  })

  const renewTrialMutation = useMutation({
    mutationFn: async (input: AdminUserIdInput) => {
      const response = await renewAdminUserTrial(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidate,
  })

  const revokeSessionsMutation = useMutation({
    mutationFn: async (input: AdminUserIdInput) => {
      const response = await revokeAdminUserSessions(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidate,
  })

  const deleteUserMutation = useMutation({
    mutationFn: async (input: AdminUserIdInput) => {
      const response = await deleteAdminUser(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidate,
  })

  // Every action is one server call per user, so the batch runs one at a
  // time and stops at the first refusal.
  const bulkUsersMutation = useMutation({
    mutationFn: async ({
      action,
      userIds,
    }: {
      action: AdminUsersBulkAction
      userIds: string[]
    }) => {
      for (const userId of userIds) {
        const response = await bulkActions[action]({ userId })

        if ("error" in response) {
          throw new Error(response.error)
        }
      }
    },
    onSettled: invalidate,
  })

  return {
    users,
    viewerId: first?.viewerId ?? "",
    total,
    query,
    isLoadingUsers: query.isLoading,
    isFetchingUsers: query.isFetching && !query.isFetchingNextPage,
    errorUsers: query.error,
    refetchUsers: query.refetch,

    banUserMutation,
    unbanUserMutation,
    verifyUserMutation,
    unverifyUserMutation,
    renewTrialMutation,
    revokeSessionsMutation,
    deleteUserMutation,
    bulkUsersMutation,

    handleSearchChange: (value: string) => setSearchInput(value),
    handleUnverifiedOnlyChange: (value: boolean) =>
      replaceListParams({ unverifiedOnly: value }),

    search,
    searchInput,
    unverifiedOnly,
    hasUsers: total != null && total > 0,
  }
}

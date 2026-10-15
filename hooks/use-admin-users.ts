"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { banAdminUser } from "@/server/admin/ban-admin-user"
import { deleteAdminUser } from "@/server/admin/delete-admin-user"
import { getAdminUsers } from "@/server/admin/get-admin-users"
import { renewAdminUserTrial } from "@/server/admin/renew-admin-user-trial"
import { revokeAdminUserSessions } from "@/server/admin/revoke-admin-user-sessions"
import { unbanAdminUser } from "@/server/admin/unban-admin-user"
import { unverifyAdminUser } from "@/server/admin/unverify-admin-user"
import { verifyAdminUser } from "@/server/admin/verify-admin-user"
import type { AdminUserIdInput } from "@/server/admin/admin-schema"

/** What the selection toolbar can do to many users at once. */
export type AdminUsersBulkAction = "ban" | "unban" | "revoke" | "delete"

const bulkActions = {
  ban: banAdminUser,
  unban: unbanAdminUser,
  revoke: revokeAdminUserSessions,
  delete: deleteAdminUser,
} as const

const DEFAULT_LIMIT = 10
const SEARCH_DEBOUNCE_MS = 300

export const adminUsersKeys = {
  all: ["admin-users"] as const,
  lists: () => ["admin-users", "list"] as const,
  list: (params: {
    search: string
    page: number
    limit: number
    unverifiedOnly: boolean
  }) => ["admin-users", "list", params] as const,
}

function parsePage(value: string | null): number {
  const page = Number(value)
  if (!Number.isInteger(page) || page < 1) return 1
  return page
}

function parseSearch(value: string | null): string {
  return value?.trim() ?? ""
}

export function useAdminUsers() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()

  const limit = DEFAULT_LIMIT
  const search = parseSearch(searchParams.get("q"))
  const page = parsePage(searchParams.get("page"))
  const unverifiedOnly = searchParams.get("status") === "unverified"

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  function replaceListParams(next: {
    q?: string
    page?: number
    unverifiedOnly?: boolean
  }) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextPage = next.page !== undefined ? next.page : page
    const nextUnverifiedOnly = next.unverifiedOnly ?? unverifiedOnly

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    if (nextUnverifiedOnly) params.set("status", "unverified")
    else params.delete("status")

    if (nextPage > 1) params.set("page", String(nextPage))
    else params.delete("page")

    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  useEffect(() => {
    if (searchInput === search) return

    if (searchInput === "") {
      replaceListParams({ q: "", page: 1 })
      return
    }

    const timeoutId = window.setTimeout(() => {
      replaceListParams({ q: searchInput.trim(), page: 1 })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce only on searchInput
  }, [searchInput])

  const {
    data: users,
    isLoading: isLoadingUsers,
    isFetching: isFetchingUsers,
    error: errorUsers,
    refetch: refetchUsers,
  } = useQuery({
    queryKey: adminUsersKeys.list({ search, page, limit, unverifiedOnly }),
    queryFn: async () => {
      const response = await getAdminUsers({
        search,
        page,
        limit,
        verification: unverifiedOnly ? "unverified" : "all",
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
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

  const total = users?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const hasUsers = total > 0
  const isPageOutOfRange = users != null && page > totalPages

  useEffect(() => {
    if (isLoadingUsers || !isPageOutOfRange) return
    replaceListParams({ page: totalPages })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clamp only when page/totalPages change
  }, [isLoadingUsers, isPageOutOfRange, totalPages])

  return {
    users,
    isLoadingUsers: isLoadingUsers || isPageOutOfRange,
    isFetchingUsers: isFetchingUsers || isPageOutOfRange,
    errorUsers,
    refetchUsers,

    banUserMutation,
    unbanUserMutation,
    verifyUserMutation,
    unverifyUserMutation,
    renewTrialMutation,
    revokeSessionsMutation,
    deleteUserMutation,
    bulkUsersMutation,

    handlePageChange: (nextPage: number) =>
      replaceListParams({ page: nextPage }),
    handleSearchChange: (value: string) => setSearchInput(value),
    handleUnverifiedOnlyChange: (value: boolean) =>
      replaceListParams({ unverifiedOnly: value, page: 1 }),

    page,
    limit,
    search,
    searchInput,
    unverifiedOnly,
    hasUsers,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  }
}

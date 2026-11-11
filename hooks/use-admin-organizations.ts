"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { deleteAdminOrganization } from "@/server/admin/delete-admin-organization"
import { getAdminOrganizations } from "@/server/admin/get-admin-organizations"
import { updateAdminOrganizationStorageLimit } from "@/server/admin/update-admin-organization-storage-limit"
import type {
  AdminOrganizationIdInput,
  AdminOrganizationListItem,
  PaginatedAdminResult,
  UpdateAdminStorageLimitInput,
} from "@/server/admin/admin-schema"
import { useInfiniteList } from "@/hooks/use-infinite-list"
import { LIST_PAGE_SIZE, nextPageFromTotal } from "@/lib/list-page"

const SEARCH_DEBOUNCE_MS = 300

export const adminOrganizationsKeys = {
  all: ["admin-organizations"] as const,
  lists: () => ["admin-organizations", "list"] as const,
  list: (params: { search: string }) =>
    ["admin-organizations", "list", params] as const,
}

type AdminOrganizationsPage =
  PaginatedAdminResult<AdminOrganizationListItem> & {
    page: number
    limit: number
  }

const selectOrganizations = (page: AdminOrganizationsPage) => page.data
const getOrganizationId = (organization: AdminOrganizationListItem) =>
  organization.id

function parseSearch(value: string | null): string {
  return value?.trim() ?? ""
}

export function useAdminOrganizations() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()

  const search = parseSearch(searchParams.get("q"))

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  function replaceListParams(next: { q?: string }) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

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
      replaceListParamsRef.current({ q: searchInput.trim() })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce only on searchInput
  }, [searchInput])

  const {
    query,
    rows: organizations,
    total,
  } = useInfiniteList<AdminOrganizationsPage, AdminOrganizationListItem>({
    queryKey: adminOrganizationsKeys.list({ search }),
    fetchPage: async (page) => {
      const response = await getAdminOrganizations({
        search,
        page,
        limit: LIST_PAGE_SIZE,
      })

      return "error" in response
        ? response
        : { ...response, page, limit: LIST_PAGE_SIZE }
    },
    getNextPageParam: nextPageFromTotal,
    select: selectOrganizations,
    getId: getOrganizationId,
  })

  const deleteOrganizationMutation = useMutation({
    mutationFn: async (input: AdminOrganizationIdInput) => {
      const response = await deleteAdminOrganization(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: adminOrganizationsKeys.lists(),
      })
      router.refresh()
    },
  })

  // Each organization leaves through its own server call, so the batch
  // runs one at a time and stops at the first refusal.
  const deleteOrganizationsMutation = useMutation({
    mutationFn: async (organizationIds: string[]) => {
      for (const organizationId of organizationIds) {
        const response = await deleteAdminOrganization({ organizationId })

        if ("error" in response) {
          throw new Error(response.error)
        }
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: adminOrganizationsKeys.lists(),
      })
      router.refresh()
    },
  })

  return {
    organizations,
    total,
    query,
    isLoadingOrganizations: query.isLoading,
    isFetchingOrganizations: query.isFetching && !query.isFetchingNextPage,
    errorOrganizations: query.error,
    refetchOrganizations: query.refetch,

    deleteOrganizationMutation,
    deleteOrganizationsMutation,

    handleSearchChange: (value: string) => setSearchInput(value),

    search,
    searchInput,
    hasOrganizations: total != null && total > 0,
  }
}

export function useUpdateAdminStorageLimit() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: UpdateAdminStorageLimitInput) => {
      const response = await updateAdminOrganizationStorageLimit(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: adminOrganizationsKeys.lists(),
      })
    },
  })
}

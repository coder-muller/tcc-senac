"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { deleteAdminOrganization } from "@/server/admin/delete-admin-organization"
import { getAdminOrganizations } from "@/server/admin/get-admin-organizations"
import { updateAdminOrganizationStorageLimit } from "@/server/admin/update-admin-organization-storage-limit"
import type {
  AdminOrganizationIdInput,
  UpdateAdminStorageLimitInput,
} from "@/server/admin/admin-schema"

const DEFAULT_LIMIT = 10
const SEARCH_DEBOUNCE_MS = 300

export const adminOrganizationsKeys = {
  all: ["admin-organizations"] as const,
  lists: () => ["admin-organizations", "list"] as const,
  list: (params: { search: string; page: number; limit: number }) =>
    ["admin-organizations", "list", params] as const,
}

function parsePage(value: string | null): number {
  const page = Number(value)
  if (!Number.isInteger(page) || page < 1) return 1
  return page
}

function parseSearch(value: string | null): string {
  return value?.trim() ?? ""
}

export function useAdminOrganizations() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()

  const limit = DEFAULT_LIMIT
  const search = parseSearch(searchParams.get("q"))
  const page = parsePage(searchParams.get("page"))

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  function replaceListParams(next: { q?: string; page?: number }) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextPage = next.page !== undefined ? next.page : page

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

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
    data: organizations,
    isLoading: isLoadingOrganizations,
    isFetching: isFetchingOrganizations,
    error: errorOrganizations,
    refetch: refetchOrganizations,
  } = useQuery({
    queryKey: adminOrganizationsKeys.list({ search, page, limit }),
    queryFn: async () => {
      const response = await getAdminOrganizations({ search, page, limit })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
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

  const total = organizations?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const hasOrganizations = total > 0
  const isPageOutOfRange = organizations != null && page > totalPages

  useEffect(() => {
    if (isLoadingOrganizations || !isPageOutOfRange) return
    replaceListParams({ page: totalPages })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clamp only when page/totalPages change
  }, [isLoadingOrganizations, isPageOutOfRange, totalPages])

  return {
    organizations,
    isLoadingOrganizations: isLoadingOrganizations || isPageOutOfRange,
    isFetchingOrganizations: isFetchingOrganizations || isPageOutOfRange,
    errorOrganizations,
    refetchOrganizations,

    deleteOrganizationMutation,
    deleteOrganizationsMutation,

    handlePageChange: (nextPage: number) =>
      replaceListParams({ page: nextPage }),
    handleSearchChange: (value: string) => setSearchInput(value),

    page,
    limit,
    search,
    searchInput,
    hasOrganizations,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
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

"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { organizationStorageKeys } from "@/hooks/organization-storage-keys"
import { createCustomer } from "@/server/customers/create-customer"
import { deleteCustomer } from "@/server/customers/delete-customer"
import { getCustomerPermissions } from "@/server/customers/get-customer-permissions"
import { getCustomers } from "@/server/customers/get-customers"
import { updateCustomer } from "@/server/customers/update-customer"
import type {
  CreateCustomerInput,
  CustomerInstallmentFilter,
  UpdateCustomerInput,
} from "@/server/customers/customer-schema"
import { customerInstallmentFilters } from "@/server/customers/customer-schema"

const DEFAULT_LIMIT = 10
const SEARCH_DEBOUNCE_MS = 300

export const customersKeys = {
  all: ["customers"] as const,
  lists: () => ["customers", "list"] as const,
  list: (params: {
    search: string
    status: CustomerInstallmentFilter
    page: number
    limit: number
  }) => ["customers", "list", params] as const,
  detail: (id: string) => ["customers", "detail", id] as const,
  history: (id: string) => ["customers", "history", id] as const,
  documents: (id: string) => ["customers", "documents", id] as const,
  documentLibrary: (id: string) =>
    ["customers", "documents", id, "library"] as const,
  permissions: ["customers", "permissions"] as const,
}

export type UseCustomersOptions = {
  search?: string
  status?: CustomerInstallmentFilter
  page?: number
  limit?: number
}

function parsePage(value: string | null): number {
  const page = Number(value)
  if (!Number.isInteger(page) || page < 1) return 1
  return page
}

function parseSearch(value: string | null): string {
  return value?.trim() ?? ""
}

function parseStatus(value: string | null): CustomerInstallmentFilter {
  const status = customerInstallmentFilters.find((filter) => filter === value)
  return status ?? "all"
}

export function useCustomers(options: UseCustomersOptions = {}) {
  const queryClient = useQueryClient()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const isSearchControlled = options.search !== undefined
  const isStatusControlled = options.status !== undefined
  const isPageControlled = options.page !== undefined

  const limit = options.limit ?? DEFAULT_LIMIT
  const search =
    options.search !== undefined
      ? options.search
      : parseSearch(searchParams.get("q"))
  const status =
    options.status !== undefined
      ? options.status
      : parseStatus(searchParams.get("status"))
  const page =
    options.page !== undefined
      ? options.page
      : parsePage(searchParams.get("page"))

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  function replaceListParams(next: {
    q?: string
    status?: CustomerInstallmentFilter
    page?: number
  }) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextStatus = next.status !== undefined ? next.status : status
    const nextPage = next.page !== undefined ? next.page : page

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    if (nextStatus !== "all") params.set("status", nextStatus)
    else params.delete("status")

    if (nextPage > 1) params.set("page", String(nextPage))
    else params.delete("page")

    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  useEffect(() => {
    if (isSearchControlled || searchInput === search) return

    if (searchInput === "") {
      replaceListParams({ q: "", page: 1 })
      return
    }

    const timeoutId = window.setTimeout(() => {
      replaceListParams({ q: searchInput.trim(), page: 1 })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
    // Only react to searchInput. When `search` changes from the URL, render
    // sync updates searchInput; including `search` here would push the stale
    // input back into the URL on back/forward navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce only on searchInput
  }, [searchInput, isSearchControlled])

  const {
    data: customers,
    isLoading: isLoadingCustomers,
    isFetching: isFetchingCustomers,
    error: errorCustomers,
    refetch: refetchCustomers,
  } = useQuery({
    queryKey: customersKeys.list({ search, status, page, limit }),
    queryFn: async () => {
      const response = await getCustomers({ search, status, page, limit })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
  })

  const { data: permissions, isLoading: isLoadingPermissions } = useQuery({
    queryKey: customersKeys.permissions,
    queryFn: async () => {
      const response = await getCustomerPermissions()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  function invalidateCustomers() {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: customersKeys.all }),
      queryClient.invalidateQueries({
        queryKey: organizationStorageKeys.all,
      }),
    ])
  }

  function handleSearchChange(value: string) {
    if (isSearchControlled) return
    setSearchInput(value)
  }

  function handleStatusChange(value: CustomerInstallmentFilter) {
    if (isStatusControlled) return
    replaceListParams({ status: value, page: 1 })
  }

  function clearListFilters() {
    if (isSearchControlled && isStatusControlled) return
    replaceListParams({ q: "", status: "all", page: 1 })
  }

  function handlePageChange(nextPage: number) {
    if (isPageControlled) return
    replaceListParams({ page: nextPage })
  }

  const createCustomerMutation = useMutation({
    mutationFn: async (input: CreateCustomerInput) => {
      const response = await createCustomer(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateCustomers,
  })

  const updateCustomerMutation = useMutation({
    mutationFn: async (input: UpdateCustomerInput) => {
      const response = await updateCustomer(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateCustomers,
  })

  const deleteCustomerMutation = useMutation({
    mutationFn: async (customerId: string) => {
      const response = await deleteCustomer({ id: customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateCustomers,
  })

  const total = customers?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const hasCustomers = total > 0
  const isPageOutOfRange =
    !isPageControlled && customers != null && page > totalPages

  useEffect(() => {
    if (isPageControlled || isLoadingCustomers || !isPageOutOfRange) return
    replaceListParams({ page: totalPages })
    // replaceListParams is derived from the current URL; omit to avoid loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clamp only when page/totalPages change
  }, [isLoadingCustomers, isPageControlled, isPageOutOfRange, totalPages])

  return {
    customers,
    isLoadingCustomers: isLoadingCustomers || isPageOutOfRange,
    isFetchingCustomers: isFetchingCustomers || isPageOutOfRange,
    errorCustomers,
    refetchCustomers,

    permissions,
    isLoadingPermissions,

    createCustomerMutation,
    updateCustomerMutation,
    deleteCustomerMutation,

    handlePageChange,
    handleSearchChange,
    handleStatusChange,
    clearListFilters,

    page,
    limit,
    search,
    status,
    searchInput,
    hasCustomers,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  }
}

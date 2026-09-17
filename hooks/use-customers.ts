"use client"

import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import { organizationStorageKeys } from "@/hooks/organization-storage-keys"
import { eventsKeys } from "@/hooks/use-events"
import { searchKeys } from "@/hooks/use-global-search"
import { transactionsKeys } from "@/hooks/use-transactions"
import { createCustomer } from "@/server/customers/create-customer"
import { deleteCustomers } from "@/server/customers/delete-customers"
import { getCustomerPermissions } from "@/server/customers/get-customer-permissions"
import { getCustomers } from "@/server/customers/get-customers"
import { updateCustomer } from "@/server/customers/update-customer"
import type {
  CreateCustomerInput,
  CustomerInstallmentFilter,
  CustomerSort,
  UpdateCustomerInput,
} from "@/server/customers/customer-schema"
import {
  customerInstallmentFilters,
  customerSorts,
} from "@/server/customers/customer-schema"

const DEFAULT_LIMIT = 10
const SEARCH_DEBOUNCE_MS = 300

export const customersKeys = {
  all: ["customers"] as const,
  lists: () => ["customers", "list"] as const,
  list: (params: {
    search: string
    status: CustomerInstallmentFilter
    sort: CustomerSort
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
  sort?: CustomerSort
  page?: number
  limit?: number
}

export type CustomersListParams = {
  q?: string
  status?: CustomerInstallmentFilter
  sort?: CustomerSort
  page?: number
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

function parseSort(value: string | null): CustomerSort {
  const sort = customerSorts.find((option) => option === value)
  return sort ?? "name"
}

export function useCustomers(options: UseCustomersOptions = {}) {
  const queryClient = useQueryClient()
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
  const sort =
    options.sort !== undefined
      ? options.sort
      : parseSort(searchParams.get("sort"))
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

  // The History API skips the RSC round trip: `useSearchParams` picks the
  // change up at once and the query refetches while the previous rows stay
  // on screen. Paging earns a history entry; search, filter and sort only
  // rewrite the current one.
  function replaceListParams(
    next: CustomersListParams,
    { push = Object.keys(next).every((key) => key === "page") } = {}
  ) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextStatus = next.status !== undefined ? next.status : status
    const nextSort = next.sort !== undefined ? next.sort : sort
    const nextPage = next.page !== undefined ? next.page : page

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    if (nextStatus !== "all") params.set("status", nextStatus)
    else params.delete("status")

    if (nextSort !== "name") params.set("sort", nextSort)
    else params.delete("sort")

    if (nextPage > 1) params.set("page", String(nextPage))
    else params.delete("page")

    const url = new URL(window.location.href)
    url.search = params.toString()

    if (push) {
      window.history.pushState(null, "", url)
    } else {
      window.history.replaceState(null, "", url)
    }
  }

  const replaceListParamsRef = useRef(replaceListParams)

  useEffect(() => {
    replaceListParamsRef.current = replaceListParams
  })

  useEffect(() => {
    if (isSearchControlled || searchInput === search) return

    if (searchInput === "") {
      replaceListParams({ q: "", page: 1 })
      return
    }

    const timeoutId = window.setTimeout(() => {
      // Through the ref: a filter or sort picked while the timer ran must
      // not be undone by the snapshot this effect closed over.
      replaceListParamsRef.current({ q: searchInput.trim(), page: 1 })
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
    isPlaceholderData: isPlaceholderCustomers,
    error: errorCustomers,
    refetch: refetchCustomers,
  } = useQuery({
    queryKey: customersKeys.list({ search, status, sort, page, limit }),
    queryFn: async () => {
      const response = await getCustomers({ search, status, sort, page, limit })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
    placeholderData: keepPreviousData,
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
      // The finder names customers too.
      queryClient.invalidateQueries({ queryKey: searchKeys.all }),
    ])
  }

  // Events and transactions lose their customer with the row, so this tab
  // must not wait for its own realtime echo to redraw them.
  function invalidateAfterDelete() {
    return Promise.all([
      invalidateCustomers(),
      queryClient.invalidateQueries({ queryKey: eventsKeys.all }),
      queryClient.invalidateQueries({ queryKey: transactionsKeys.all }),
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

  function handleSortChange(value: CustomerSort) {
    replaceListParams({ sort: value, page: 1 })
  }

  // Sort is a preference, not a filter; clearing leaves it alone.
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

  const deleteCustomersMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const response = await deleteCustomers({ ids })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateAfterDelete,
  })

  const total = customers?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const hasCustomers = total > 0
  // Placeholder rows carry the previous query's total; clamping on it
  // would rewrite a URL the user just restored with Back.
  const isPageOutOfRange =
    !isPageControlled &&
    customers != null &&
    !isPlaceholderCustomers &&
    page > totalPages

  useEffect(() => {
    if (isPageControlled || isLoadingCustomers || !isPageOutOfRange) return
    replaceListParams({ page: totalPages }, { push: false })
    // replaceListParams is derived from the current URL; omit to avoid loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clamp only when page/totalPages change
  }, [isLoadingCustomers, isPageControlled, isPageOutOfRange, totalPages])

  return {
    customers,
    isLoadingCustomers: isLoadingCustomers || isPageOutOfRange,
    isFetchingCustomers: isFetchingCustomers || isPageOutOfRange,
    isPlaceholderCustomers,
    errorCustomers,
    refetchCustomers,

    permissions,
    isLoadingPermissions,

    createCustomerMutation,
    updateCustomerMutation,
    deleteCustomersMutation,

    handlePageChange,
    handleSearchChange,
    handleStatusChange,
    handleSortChange,
    clearListFilters,

    page,
    limit,
    search,
    status,
    sort,
    searchInput,
    hasCustomers,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  }
}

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
import { useInfiniteList } from "@/hooks/use-infinite-list"
import { transactionsKeys } from "@/hooks/use-transactions"
import { LIST_PAGE_SIZE, nextPageFromTotal } from "@/lib/list-page"
import { createCustomer } from "@/server/customers/create-customer"
import { deleteCustomers } from "@/server/customers/delete-customers"
import { getCustomerPermissions } from "@/server/customers/get-customer-permissions"
import { getCustomers } from "@/server/customers/get-customers"
import { updateCustomer } from "@/server/customers/update-customer"
import type {
  CreateCustomerInput,
  CustomerInstallmentFilter,
  CustomerListItem,
  CustomerSort,
  PaginatedResult,
  UpdateCustomerInput,
} from "@/server/customers/customer-schema"
import {
  customerInstallmentFilters,
  customerSorts,
} from "@/server/customers/customer-schema"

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
  // The infinite list caches pages, a different shape than `list`.
  infinite: (params: {
    search: string
    status: CustomerInstallmentFilter
    sort: CustomerSort
  }) => ["customers", "list", "infinite", params] as const,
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
}

type CustomersPage = PaginatedResult<CustomerListItem> & {
  page: number
  limit: number
}

const selectCustomers = (page: CustomersPage) => page.data
const customerId = (customer: CustomerListItem) => customer.id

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

// Permissions and the three writes, shared by the page list and the
// single-page lookups (the customer combobox).
function useCustomerActions() {
  const queryClient = useQueryClient()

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

  const createCustomerMutation = useMutation({
    mutationFn: async (input: CreateCustomerInput) => {
      const response = await createCustomer(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    // Not awaited: the dialog closes now and the loaded pages catch up, and
    // the page highlights the row once it arrives.
    onSuccess: () => {
      void invalidateCustomers()
    },
  })

  const updateCustomerMutation = useMutation({
    mutationFn: async (input: UpdateCustomerInput) => {
      const response = await updateCustomer(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    // Not awaited: the dialog closes now and the loaded pages catch up, and
    // the page highlights the row once it arrives.
    onSuccess: () => {
      void invalidateCustomers()
    },
  })

  const deleteCustomersMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const response = await deleteCustomers({ ids })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    // Not awaited: the page starts the rows' exit before the refetch drops them.
    onSuccess: () => {
      void invalidateAfterDelete()
    },
    // Part of the batch may have been removed, or the list was stale.
    onError: () => {
      void invalidateAfterDelete()
    },
  })

  return {
    permissions,
    isLoadingPermissions,
    createCustomerMutation,
    updateCustomerMutation,
    deleteCustomersMutation,
  }
}

/** One page of customers for lookups (the customer combobox). */
export function useCustomers(options: UseCustomersOptions = {}) {
  const search = options.search ?? ""
  const status = options.status ?? "all"
  const sort = options.sort ?? "name"
  const page = options.page ?? 1
  const limit = options.limit ?? LIST_PAGE_SIZE

  const {
    data: customers,
    isLoading: isLoadingCustomers,
    isFetching: isFetchingCustomers,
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

  return {
    customers,
    isLoadingCustomers,
    isFetchingCustomers,
    errorCustomers,
    refetchCustomers,
    ...useCustomerActions(),
  }
}

/** The customers page: URL-driven search, filter and sort, infinite scroll. */
export function useCustomersList() {
  const searchParams = useSearchParams()

  const search = parseSearch(searchParams.get("q"))
  const status = parseStatus(searchParams.get("status"))
  const sort = parseSort(searchParams.get("sort"))

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  // The History API skips the RSC round trip: `useSearchParams` picks the
  // change up at once and the query refetches while the previous rows stay
  // on screen. Every change rewrites the current entry; an old `?page=` link
  // loses its page here.
  function replaceListParams(next: CustomersListParams) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextStatus = next.status !== undefined ? next.status : status
    const nextSort = next.sort !== undefined ? next.sort : sort

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    if (nextStatus !== "all") params.set("status", nextStatus)
    else params.delete("status")

    if (nextSort !== "name") params.set("sort", nextSort)
    else params.delete("sort")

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
      replaceListParamsRef.current({ q: "" })
      return
    }

    const timeoutId = window.setTimeout(() => {
      // Through the ref: a filter or sort picked while the timer ran must
      // not be undone by the snapshot this effect closed over.
      replaceListParamsRef.current({ q: searchInput.trim() })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
    // Only react to searchInput. When `search` changes from the URL, render
    // sync updates searchInput; including `search` here would push the stale
    // input back into the URL on back/forward navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce only on searchInput
  }, [searchInput])

  const {
    query,
    rows: customers,
    first,
    total,
  } = useInfiniteList<CustomersPage, CustomerListItem>({
    queryKey: customersKeys.infinite({ search, status, sort }),
    fetchPage: async (page) => {
      const response = await getCustomers({
        search,
        status,
        sort,
        page,
        limit: LIST_PAGE_SIZE,
      })

      return "error" in response
        ? response
        : { ...response, page, limit: LIST_PAGE_SIZE }
    },
    getNextPageParam: nextPageFromTotal,
    select: selectCustomers,
    getId: customerId,
  })

  const actions = useCustomerActions()

  function handleSearchChange(value: string) {
    setSearchInput(value)
  }

  function handleStatusChange(value: CustomerInstallmentFilter) {
    replaceListParams({ status: value })
  }

  function handleSortChange(value: CustomerSort) {
    replaceListParams({ sort: value })
  }

  // Sort is a preference, not a filter; clearing leaves it alone.
  function clearListFilters() {
    // Resetting the input also drops a debounce that has not fired yet.
    setSearchInput("")
    replaceListParams({ q: "", status: "all" })
  }

  return {
    customers,
    firstPage: first,
    total: total ?? 0,
    query,
    isLoadingCustomers: query.isLoading,
    isFetchingCustomers: query.isFetching,
    errorCustomers: query.error,
    refetchCustomers: query.refetch,

    ...actions,

    handleSearchChange,
    handleStatusChange,
    handleSortChange,
    clearListFilters,

    search,
    status,
    sort,
    searchInput,
  }
}

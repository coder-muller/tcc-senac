"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import {
  applyPeriodToSearchParams,
  resolvePeriodRange,
  type DateOnlyRange,
} from "@/lib/finances/period"
import { createTransaction } from "@/server/transactions/create-transaction"
import { searchKeys } from "@/hooks/use-global-search"
import { deleteTransactions } from "@/server/transactions/delete-transactions"
import { getTransactionMonthSummary } from "@/server/transactions/get-transaction-month-summary"
import { getTransactionPermissions } from "@/server/transactions/get-transaction-permissions"
import { getTransactions } from "@/server/transactions/get-transactions"
import { updateTransaction } from "@/server/transactions/update-transaction"
import type {
  CreateTransactionInput,
  TransactionSort,
  UpdateTransactionInput,
} from "@/server/transactions/transaction-schema"

const DEFAULT_LIMIT = 10
const SEARCH_DEBOUNCE_MS = 300

/** Whether the viewer may book money, for screens outside finances. */
export function useTransactionPermissions() {
  return useQuery({
    queryKey: transactionsKeys.permissions,
    queryFn: async () => {
      const response = await getTransactionPermissions()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })
}

export const transactionsKeys = {
  all: ["transactions"] as const,
  list: (params: {
    search: string
    page: number
    limit: number
    type?: "INCOME" | "EXPENSE"
    sort: TransactionSort
    from: string
    to: string
  }) => ["transactions", "list", params] as const,
  summary: (params: { from: string; to: string }) =>
    ["transactions", "summary", params] as const,
  permissions: ["transactions", "permissions"] as const,
}

function parsePage(value: string | null): number {
  const page = Number(value)
  if (!Number.isInteger(page) || page < 1) return 1
  return page
}

function parseSearch(value: string | null): string {
  return value?.trim() ?? ""
}

function parseType(value: string | null): "INCOME" | "EXPENSE" | undefined {
  if (value === "INCOME" || value === "EXPENSE") return value
  return undefined
}

function parseSort(value: string | null): TransactionSort {
  return value === "AMOUNT" ? "AMOUNT" : "DATE"
}

export function useTransactions() {
  const queryClient = useQueryClient()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const limit = DEFAULT_LIMIT
  const search = parseSearch(searchParams.get("q"))
  const page = parsePage(searchParams.get("page"))
  const type = parseType(searchParams.get("type"))
  const sort = parseSort(searchParams.get("sort"))
  const period = resolvePeriodRange(
    searchParams.get("from"),
    searchParams.get("to")
  )

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  function replaceListParams(next: {
    q?: string
    page?: number
    type?: "INCOME" | "EXPENSE" | null
    sort?: TransactionSort
    period?: DateOnlyRange
  }) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextPage = next.page !== undefined ? next.page : page
    const nextType = next.type === undefined ? type : (next.type ?? undefined)
    const nextSort = next.sort ?? sort
    const nextPeriod = next.period ?? period

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    if (nextType) params.set("type", nextType)
    else params.delete("type")

    if (nextSort !== "DATE") params.set("sort", nextSort)
    else params.delete("sort")

    if (nextPage > 1) params.set("page", String(nextPage))
    else params.delete("page")

    applyPeriodToSearchParams(params, nextPeriod)

    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  const replaceListParamsRef = useRef(replaceListParams)

  useEffect(() => {
    replaceListParamsRef.current = replaceListParams
  })

  useEffect(() => {
    if (searchInput === search) return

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
  }, [searchInput])

  const {
    data: permissions,
    isLoading: isLoadingPermissions,
    error: errorPermissions,
    refetch: refetchPermissions,
  } = useQuery({
    queryKey: transactionsKeys.permissions,
    queryFn: async () => {
      const response = await getTransactionPermissions()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  const canReadList = !isLoadingPermissions && permissions?.canRead === true

  const {
    data: transactions,
    isLoading: isLoadingTransactions,
    isFetching: isFetchingTransactions,
    error: errorTransactions,
    refetch: refetchTransactions,
  } = useQuery({
    queryKey: transactionsKeys.list({
      search,
      page,
      limit,
      type,
      sort,
      from: period.from,
      to: period.to,
    }),
    enabled: canReadList,
    queryFn: async () => {
      const response = await getTransactions({
        search,
        page,
        limit,
        type,
        sort,
        from: period.from,
        to: period.to,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
  })

  const {
    data: summary,
    isLoading: isLoadingSummary,
    error: errorSummary,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: transactionsKeys.summary({
      from: period.from,
      to: period.to,
    }),
    enabled: canReadList,
    queryFn: async () => {
      const response = await getTransactionMonthSummary({
        from: period.from,
        to: period.to,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  function invalidateTransactions() {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: transactionsKeys.all }),
      queryClient.invalidateQueries({ queryKey: ["categories"] }),
      queryClient.invalidateQueries({ queryKey: searchKeys.all }),
    ])
  }

  function handleSearchChange(value: string) {
    setSearchInput(value)
  }

  function handlePageChange(nextPage: number) {
    replaceListParams({ page: nextPage })
  }

  function handleTypeChange(nextType: "INCOME" | "EXPENSE" | undefined) {
    replaceListParams({ type: nextType ?? null, page: 1 })
  }

  function handleSortChange(nextSort: TransactionSort) {
    replaceListParams({ sort: nextSort, page: 1 })
  }

  function handlePeriodChange(nextPeriod: DateOnlyRange) {
    replaceListParams({ period: nextPeriod, page: 1 })
  }

  const createTransactionMutation = useMutation({
    mutationFn: async (input: CreateTransactionInput) => {
      const response = await createTransaction(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateTransactions,
  })

  const updateTransactionMutation = useMutation({
    mutationFn: async (input: UpdateTransactionInput) => {
      const response = await updateTransaction(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateTransactions,
  })

  const deleteTransactionsMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const response = await deleteTransactions({ ids })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateTransactions,
  })

  const total = transactions?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const hasTransactions = total > 0
  const isPageOutOfRange = transactions != null && page > totalPages

  useEffect(() => {
    if (!canReadList || isLoadingTransactions || !isPageOutOfRange) return
    replaceListParams({ page: totalPages })
    // replaceListParams is derived from the current URL; omit to avoid loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clamp only when page/totalPages change
  }, [canReadList, isLoadingTransactions, isPageOutOfRange, totalPages])

  return {
    transactions,
    isLoadingTransactions: isLoadingTransactions || isPageOutOfRange,
    isFetchingTransactions: isFetchingTransactions || isPageOutOfRange,
    errorTransactions,
    refetchTransactions,

    summary,
    isLoadingSummary,
    errorSummary,
    refetchSummary,
    from: period.from,
    to: period.to,

    permissions,
    isLoadingPermissions,
    errorPermissions,
    refetchPermissions,

    createTransactionMutation,
    updateTransactionMutation,
    deleteTransactionsMutation,

    handlePageChange,
    handleSearchChange,
    handleTypeChange,
    handleSortChange,
    handlePeriodChange,

    page,
    limit,
    search,
    searchInput,
    type,
    sort,
    hasTransactions,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  }
}

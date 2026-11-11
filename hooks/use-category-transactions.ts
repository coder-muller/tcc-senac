"use client"

import { useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { useInfiniteList } from "@/hooks/use-infinite-list"
import type { TransactionType } from "@/lib/db/schema"
import { resolvePeriodRange } from "@/lib/finances/period"
import {
  applyReportCategoryKeyToSearchParams,
  parseReportCategoryKey,
} from "@/lib/reports/categories"
import { LIST_PAGE_SIZE, nextPageFromTotal } from "@/lib/list-page"
import { getTransactions } from "@/server/transactions/get-transactions"
import type { TransactionListItem } from "@/server/transactions/transaction-schema"

type CategoryTransactionsPage = {
  data: TransactionListItem[]
  total: number
  page: number
  limit: number
}

const selectTransactions = (page: CategoryTransactionsPage) => page.data
const getTransactionId = (transaction: TransactionListItem) => transaction.id

export const categoryTransactionsKeys = {
  list: (params: {
    from: string
    to: string
    type: TransactionType
    categoryIds: Array<string | null>
    limit: number
  }) => ["reports", "category-transactions", params] as const,
}

type UseCategoryTransactionsParams = {
  type: TransactionType
  /** Categories behind the selected slice, or null while nothing is selected. */
  categoryIds: Array<string | null> | null
  /**
   * Whether the selection is still on screen. The ids outlive the panel's
   * closing animation on purpose, so the caller says when they stop standing
   * for something the reader is looking at - a closed panel should not go
   * fetching again when the period moves under it.
   */
  enabled?: boolean
}

export function useCategoryTransactions({
  type,
  categoryIds,
  enabled: isSelectionOpen = true,
}: UseCategoryTransactionsParams) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const search = searchParams.toString()

  const limit = LIST_PAGE_SIZE
  const selectedKey = parseReportCategoryKey(searchParams.get("category"))
  const period = resolvePeriodRange(
    searchParams.get("from"),
    searchParams.get("to")
  )

  function replaceParams(params: URLSearchParams) {
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  function handleCategorySelect(nextKey: string | null) {
    const params = new URLSearchParams(search)
    applyReportCategoryKeyToSearchParams(
      params,
      nextKey === selectedKey ? null : nextKey
    )
    replaceParams(params)
  }

  const enabled =
    isSelectionOpen && categoryIds !== null && categoryIds.length > 0

  const { query, rows, total } = useInfiniteList<
    CategoryTransactionsPage,
    TransactionListItem
  >({
    queryKey: categoryTransactionsKeys.list({
      from: period.from,
      to: period.to,
      type,
      categoryIds: categoryIds ?? [],
      limit,
    }),
    enabled,
    fetchPage: async (page) => {
      const response = await getTransactions({
        from: period.from,
        to: period.to,
        type,
        categoryIds: categoryIds ?? undefined,
        sort: "AMOUNT",
        page,
        limit,
      })

      return "error" in response ? response : { ...response, page, limit }
    },
    getNextPageParam: nextPageFromTotal,
    select: selectTransactions,
    getId: getTransactionId,
  })

  /**
   * Which selection the rows on screen belong to. Switching selection keeps
   * the previous ones on purpose - that continuity is what the panel animates
   * over - but a new category or period makes them somebody else's, and the panel
   * should stop counting them as the current slice until the answer lands.
   */
  const selection = JSON.stringify({
    from: period.from,
    to: period.to,
    type,
    categoryIds,
  })
  const [renderedSelection, setRenderedSelection] = useState(selection)

  if (!query.isPlaceholderData && renderedSelection !== selection) {
    setRenderedSelection(selection)
  }

  const isStaleSelection =
    query.isPlaceholderData && renderedSelection !== selection

  return {
    selectedKey,
    handleCategorySelect,

    query,
    transactions: rows,
    total: total ?? 0,
    /** Changes with the category or period, to reset row motion. */
    selection,
    isLoadingTransactions: query.isLoading,
    isFetchingTransactions: query.isFetching,
    isStaleSelection,
    // A failed next page keeps the loaded rows; the footer offers the retry.
    errorTransactions: query.isFetchNextPageError ? null : query.error,
    refetchTransactions: query.refetch,
  }
}

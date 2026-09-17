"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { TransactionType } from "@/lib/db/schema"
import { resolvePeriodRange } from "@/lib/finances/period"
import {
  applyReportCategoryKeyToSearchParams,
  parseReportCategoryKey,
  REPORT_CATEGORY_PAGE_PARAM,
} from "@/lib/reports/categories"
import { getTransactions } from "@/server/transactions/get-transactions"

const DEFAULT_LIMIT = 10

export const categoryTransactionsKeys = {
  list: (params: {
    from: string
    to: string
    type: TransactionType
    categoryIds: Array<string | null>
    page: number
    limit: number
  }) => ["reports", "category-transactions", params] as const,
}

function parsePage(value: string | null): number {
  const page = Number(value)
  if (!Number.isInteger(page) || page < 1) return 1
  return page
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

  const limit = DEFAULT_LIMIT
  const page = parsePage(searchParams.get(REPORT_CATEGORY_PAGE_PARAM))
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

  function handlePageChange(nextPage: number) {
    const params = new URLSearchParams(search)

    if (nextPage > 1) params.set(REPORT_CATEGORY_PAGE_PARAM, String(nextPage))
    else params.delete(REPORT_CATEGORY_PAGE_PARAM)

    replaceParams(params)
  }

  const enabled =
    isSelectionOpen && categoryIds !== null && categoryIds.length > 0

  const {
    data: transactions,
    isLoading: isLoadingTransactions,
    isFetching: isFetchingTransactions,
    isPlaceholderData,
    error: errorTransactions,
    refetch: refetchTransactions,
  } = useQuery({
    queryKey: categoryTransactionsKeys.list({
      from: period.from,
      to: period.to,
      type,
      categoryIds: categoryIds ?? [],
      page,
      limit,
    }),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await getTransactions({
        from: period.from,
        to: period.to,
        type,
        categoryIds: categoryIds ?? undefined,
        sort: "AMOUNT",
        page,
        limit,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
  })

  /**
   * Which selection the rows on screen belong to. Turning the page keeps the
   * previous ones on purpose - that continuity is what the panel animates over
   * - but a new category or period makes them somebody else's, and the panel
   * should stop counting them as the current slice until the answer lands.
   */
  const selection = JSON.stringify({
    from: period.from,
    to: period.to,
    type,
    categoryIds,
  })
  const [renderedSelection, setRenderedSelection] = useState(selection)

  if (!isPlaceholderData && renderedSelection !== selection) {
    setRenderedSelection(selection)
  }

  const isStaleSelection = isPlaceholderData && renderedSelection !== selection

  const total = transactions?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))
  // Placeholder rows carry the previous slice's total; clamping on it would
  // rewrite a URL the user just restored with Back.
  const isPageOutOfRange =
    transactions != null && !isPlaceholderData && page > totalPages

  useEffect(() => {
    if (!enabled || isLoadingTransactions || !isPageOutOfRange) return
    const params = new URLSearchParams(search)

    if (totalPages > 1) {
      params.set(REPORT_CATEGORY_PAGE_PARAM, String(totalPages))
    } else {
      params.delete(REPORT_CATEGORY_PAGE_PARAM)
    }

    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
    // The params are derived from the current URL; omit them to avoid loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clamp only when page/totalPages change
  }, [enabled, isLoadingTransactions, isPageOutOfRange, totalPages])

  return {
    selectedKey,
    handleCategorySelect,

    transactions,
    isLoadingTransactions: isLoadingTransactions || isPageOutOfRange,
    isFetchingTransactions: isFetchingTransactions || isPageOutOfRange,
    isStaleSelection,
    errorTransactions,
    refetchTransactions,

    handlePageChange,
    page,
    limit,
    total,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  }
}

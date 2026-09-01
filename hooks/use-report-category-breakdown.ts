"use client"

import { useEffect } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { TransactionType } from "@/lib/db/schema"
import { resolvePeriodRange } from "@/lib/finances/period"
import {
  applyReportCategoryKeyToSearchParams,
  applyReportCategoryTypeToSearchParams,
  DEFAULT_REPORT_CATEGORY_TYPE,
  parseReportCategoryType,
} from "@/lib/reports/categories"
import { getCategoryBreakdown } from "@/server/reports/get-category-breakdown"

export const categoryBreakdownKeys = {
  breakdown: (params: { from: string; to: string; type: TransactionType }) =>
    ["reports", "category-breakdown", params] as const,
}

export function useReportCategoryBreakdown({ enabled }: { enabled: boolean }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const period = resolvePeriodRange(
    searchParams.get("from"),
    searchParams.get("to")
  )
  const type = parseReportCategoryType(searchParams.get("type"))
  const expectedTypeParam = type === DEFAULT_REPORT_CATEGORY_TYPE ? null : type
  const typeParam = searchParams.get("type")
  const search = searchParams.toString()

  useEffect(() => {
    if (typeParam === expectedTypeParam) {
      return
    }

    const params = new URLSearchParams(search)
    applyReportCategoryTypeToSearchParams(params, type)
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }, [expectedTypeParam, pathname, router, search, type, typeParam])

  function handleTypeChange(nextType: TransactionType) {
    const params = new URLSearchParams(search)
    applyReportCategoryTypeToSearchParams(params, nextType)
    // Income and expense never share categories, so a selection made under one
    // type is meaningless under the other.
    applyReportCategoryKeyToSearchParams(params, null)
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  const {
    data: rows,
    error: errorBreakdown,
    refetch: refetchBreakdown,
  } = useQuery({
    queryKey: categoryBreakdownKeys.breakdown({
      from: period.from,
      to: period.to,
      type,
    }),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await getCategoryBreakdown({
        from: period.from,
        to: period.to,
        type,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  return {
    from: period.from,
    to: period.to,
    type,
    handleTypeChange,
    rows,
    errorBreakdown,
    refetchBreakdown,
  }
}

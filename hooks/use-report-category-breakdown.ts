"use client"

import { useSearchParams } from "next/navigation"
import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { TransactionType } from "@/lib/db/schema"
import { resolvePeriodRange } from "@/lib/finances/period"
import { getCategoryBreakdown } from "@/server/reports/get-category-breakdown"

export const categoryBreakdownKeys = {
  breakdown: (params: { from: string; to: string; type: TransactionType }) =>
    ["reports", "category-breakdown", params] as const,
}

export function useReportCategoryBreakdown({
  enabled,
  type,
}: {
  enabled: boolean
  type: TransactionType
}) {
  const searchParams = useSearchParams()
  const period = resolvePeriodRange(
    searchParams.get("from"),
    searchParams.get("to")
  )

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
    rows,
    errorBreakdown,
    refetchBreakdown,
  }
}

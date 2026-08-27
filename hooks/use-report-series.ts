"use client"

import { useEffect } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { resolvePeriodRange } from "@/lib/finances/period"
import {
  applyGroupToSearchParams,
  parseReportSeriesGroup,
  resolveReportSeriesGroup,
  type ReportSeriesGroup,
} from "@/lib/reports/series"
import { getRevenueExpenseSeries } from "@/server/reports/get-revenue-expense-series"

export const reportsKeys = {
  series: (params: { from: string; to: string; group: ReportSeriesGroup }) =>
    ["reports", "series", params] as const,
}

export function useReportSeries({ enabled }: { enabled: boolean }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const period = resolvePeriodRange(
    searchParams.get("from"),
    searchParams.get("to")
  )
  const requestedGroup = parseReportSeriesGroup(searchParams.get("group"))
  const group = resolveReportSeriesGroup(period, requestedGroup)
  const expectedGroupParam = group === "day" ? null : group
  const groupParam = searchParams.get("group")
  const search = searchParams.toString()

  useEffect(() => {
    if (groupParam === expectedGroupParam) {
      return
    }

    const params = new URLSearchParams(search)
    applyGroupToSearchParams(params, period, requestedGroup)
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }, [
    expectedGroupParam,
    groupParam,
    pathname,
    period,
    requestedGroup,
    router,
    search,
  ])

  function handleGroupChange(nextGroup: ReportSeriesGroup) {
    const params = new URLSearchParams(search)
    applyGroupToSearchParams(params, period, nextGroup)
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  const {
    data: series,
    error: errorSeries,
    refetch: refetchSeries,
  } = useQuery({
    queryKey: reportsKeys.series({
      from: period.from,
      to: period.to,
      group,
    }),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await getRevenueExpenseSeries({
        from: period.from,
        to: period.to,
        group,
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
    group,
    handleGroupChange,
    series,
    errorSeries,
    refetchSeries,
  }
}

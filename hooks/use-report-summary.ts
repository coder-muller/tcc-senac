"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { transactionsKeys } from "@/hooks/use-transactions"
import {
  applyPeriodToSearchParams,
  resolvePeriodRange,
  type DateOnlyRange,
} from "@/lib/finances/period"
import { getTransactionMonthSummary } from "@/server/transactions/get-transaction-month-summary"

export function useReportSummary({ enabled }: { enabled: boolean }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const period = resolvePeriodRange(
    searchParams.get("from"),
    searchParams.get("to")
  )

  function handlePeriodChange(nextPeriod: DateOnlyRange) {
    const params = new URLSearchParams(searchParams.toString())
    applyPeriodToSearchParams(params, nextPeriod)
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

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
    enabled,
    placeholderData: keepPreviousData,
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

  return {
    from: period.from,
    to: period.to,
    handlePeriodChange,
    summary,
    isLoadingSummary,
    errorSummary,
    refetchSummary,
  }
}

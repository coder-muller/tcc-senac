"use client"

import { useQuery } from "@tanstack/react-query"

import { getCustomerOdontogramMarks } from "@/server/customers/get-customer-odontogram-marks"
import type { OdontogramMark } from "@/server/customers/customer-history-schema"

import { customersKeys } from "./use-customers"

const ODONTOGRAM_STALE_TIME_MS = 30_000

export function useCustomerOdontogramMarks(customerId: string, enabled = true) {
  const query = useQuery({
    queryKey: customersKeys.odontogram(customerId),
    enabled,
    staleTime: ODONTOGRAM_STALE_TIME_MS,
    queryFn: async () => {
      const response = await getCustomerOdontogramMarks({ customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  const marks = query.data ?? []
  const marksByTooth = new Map<string, OdontogramMark>(
    marks.map((mark) => [mark.toothFdi, mark])
  )

  return {
    marks,
    marksByTooth,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  }
}

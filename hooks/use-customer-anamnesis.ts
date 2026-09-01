"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { anamnesisKeys } from "@/hooks/use-anamnesis-template"
import { getCustomerAnamnesis } from "@/server/anamnesis/get-customer-anamnesis"
import { updateCustomerAnamnesis } from "@/server/anamnesis/update-customer-anamnesis"
import type { AnamnesisAnswers } from "@/server/anamnesis/anamnesis-schema"

export function useCustomerAnamnesis(
  customerId: string,
  options?: { enabled?: boolean }
) {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: anamnesisKeys.customer(customerId),
    enabled: (options?.enabled ?? true) && Boolean(customerId),
    queryFn: async () => {
      const response = await getCustomerAnamnesis({ customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  const saveAnamnesis = useMutation({
    mutationFn: async (answers: AnamnesisAnswers) => {
      const response = await updateCustomerAnamnesis({ customerId, answers })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: anamnesisKeys.customer(customerId),
      }),
  })

  return {
    anamnesis: query.data,
    isLoadingAnamnesis: query.isLoading,
    errorAnamnesis: query.error,
    refetchAnamnesis: query.refetch,
    saveAnamnesis,
  }
}

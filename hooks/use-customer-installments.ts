"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { CustomerInstallment } from "@/lib/installments"
import { eventsKeys } from "@/hooks/use-events"
import { transactionsKeys } from "@/hooks/use-transactions"
import { deleteEventInstallment } from "@/server/events/delete-event-installment"
import { getCustomerInstallments } from "@/server/events/get-customer-installments"
import { getEventPermissions } from "@/server/events/get-event-permissions"
import { payEventInstallment } from "@/server/events/pay-event-installment"
import { unpayEventInstallment } from "@/server/events/unpay-event-installment"
import { updateEventInstallment } from "@/server/events/update-event-installment"

export const installmentsKeys = {
  all: ["installments"] as const,
  customer: (customerId: string) =>
    ["installments", "customer", customerId] as const,
}

const INSTALLMENTS_STALE_TIME_MS = 30_000

function reviveInstallment(
  installment: CustomerInstallment
): CustomerInstallment {
  return {
    ...installment,
    eventCanceledAt: installment.eventCanceledAt
      ? new Date(installment.eventCanceledAt)
      : null,
  }
}

export type PayInstallmentVariables = {
  id: string
  occurredOn: string
  amount: string
  paymentMethod: CustomerInstallment["paymentMethod"]
}

export type UpdateInstallmentVariables = {
  id: string
  dueDate: string
  amount: string
}

export function useCustomerInstallments(customerId: string, enabled: boolean) {
  const queryClient = useQueryClient()

  const installmentsQuery = useQuery({
    queryKey: installmentsKeys.customer(customerId),
    queryFn: async () => {
      const response = await getCustomerInstallments({ customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data.map(reviveInstallment)
    },
    enabled,
    staleTime: INSTALLMENTS_STALE_TIME_MS,
  })

  const { data: permissions, error: errorPermissions } = useQuery({
    queryKey: eventsKeys.permissions,
    queryFn: async () => {
      const response = await getEventPermissions()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    enabled,
  })

  /** Installments move money, so events, finances and reports all go stale. */
  function invalidateAll() {
    void queryClient.invalidateQueries({ queryKey: installmentsKeys.all })
    void queryClient.invalidateQueries({ queryKey: eventsKeys.all })
    void queryClient.invalidateQueries({ queryKey: transactionsKeys.all })
  }

  const payMutation = useMutation({
    mutationFn: async (variables: PayInstallmentVariables) => {
      const response = await payEventInstallment(variables)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return reviveInstallment(response.data)
    },
    onSuccess: invalidateAll,
  })

  const unpayMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await unpayEventInstallment({ id })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return reviveInstallment(response.data)
    },
    onSuccess: invalidateAll,
  })

  const updateMutation = useMutation({
    mutationFn: async (variables: UpdateInstallmentVariables) => {
      const response = await updateEventInstallment(variables)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return reviveInstallment(response.data)
    },
    onSuccess: invalidateAll,
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await deleteEventInstallment({ id })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateAll,
  })

  return {
    installments: installmentsQuery.data ?? [],
    isLoading: installmentsQuery.isLoading,
    error: installmentsQuery.error,
    refetch: installmentsQuery.refetch,
    permissions: {
      canUpdate: permissions?.canUpdate ?? false,
      canDelete: permissions?.canDelete ?? false,
    },
    errorPermissions,
    payMutation,
    unpayMutation,
    updateMutation,
    deleteMutation,
  }
}

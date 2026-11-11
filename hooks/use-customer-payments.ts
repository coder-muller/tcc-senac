"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import {
  customerPaymentFilters,
  customerPaymentSorts,
  type CustomerPayment,
  type CustomerPaymentTotals,
} from "@/lib/payments"
import { scheduleInvalidation } from "@/hooks/realtime-invalidation"
import { useInfiniteList } from "@/hooks/use-infinite-list"
import { eventsKeys } from "@/hooks/use-events"
import { transactionsKeys } from "@/hooks/use-transactions"
import { deleteEventInstallment } from "@/server/events/delete-event-installment"
import { deleteEventPayment } from "@/server/events/delete-event-payment"
import { getEventPermissions } from "@/server/events/get-event-permissions"
import { payEventInstallment } from "@/server/events/pay-event-installment"
import { payEventInstallments } from "@/server/events/pay-event-installments"
import { unpayEventInstallment } from "@/server/events/unpay-event-installment"
import { updateEventInstallment } from "@/server/events/update-event-installment"
import { createCustomerPayment } from "@/server/payments/create-customer-payment"
import { deleteCustomerPayment } from "@/server/payments/delete-customer-payment"
import { getCustomerPayments } from "@/server/payments/get-customer-payments"
import { getCustomerPaymentTotals } from "@/server/payments/get-customer-payment-totals"
import { getTransactionPermissions } from "@/server/transactions/get-transaction-permissions"
import type { CreateCustomerPaymentInput } from "@/server/payments/customer-payment-schema"

import { LIST_PAGE_SIZE, nextPageFromTotal } from "@/lib/list-page"
import { useRowMotion } from "@/components/protected/list/use-row-motion"

import { paymentsKeys } from "./payments-keys"
import { useListSearchParams } from "./use-list-search-params"

export { paymentsKeys }

const PAYMENTS_STALE_TIME_MS = 30_000

const EMPTY_TOTALS: CustomerPaymentTotals = {
  overdue: { count: 0, amount: "0.00" },
  upcoming: { count: 0, amount: "0.00" },
  paid: { count: 0, amount: "0.00" },
}

function revivePayment(payment: CustomerPayment): CustomerPayment {
  return {
    ...payment,
    eventStart: payment.eventStart ? new Date(payment.eventStart) : null,
    eventCanceledAt: payment.eventCanceledAt
      ? new Date(payment.eventCanceledAt)
      : null,
    seriesStart: payment.seriesStart ? new Date(payment.seriesStart) : null,
  }
}

type PaymentsPage = {
  data: CustomerPayment[]
  total: number
  page: number
  limit: number
}

// Module-level, so the flattened rows stay memoized across renders.
const selectPayments = (page: PaymentsPage) => page.data
const getPaymentId = (payment: CustomerPayment) => payment.id

export type PayPaymentVariables = {
  id: string
  occurredOn: string
  amount: string
  paymentMethod: CustomerPayment["paymentMethod"]
}

export type PayManyPaymentsVariables = {
  ids: string[]
  occurredOn: string
  paymentMethod: CustomerPayment["paymentMethod"]
}

export type UpdatePaymentVariables = {
  id: string
  dueDate: string
  amount: string
}

type UseCustomerPaymentsOptions = {
  /** Date-only "today" from the viewer's clock, so overdue matches their day. */
  today: string
}

export function useCustomerPayments(
  customerId: string,
  { today }: UseCustomerPaymentsOptions
) {
  const queryClient = useQueryClient()
  const list = useListSearchParams({
    filters: customerPaymentFilters,
    defaultFilter: "all",
    sorts: customerPaymentSorts,
    defaultSort: "status",
  })
  const { search, filter: status, sort } = list
  // The filters of the list: motion and the page's selection start over when
  // it changes.
  const listKey = JSON.stringify([search, status, sort])

  const {
    query: listQuery,
    rows,
    total,
  } = useInfiniteList({
    queryKey: paymentsKeys.list(customerId, { search, status, sort }),
    fetchPage: async (page): Promise<PaymentsPage | { error: string }> => {
      const response = await getCustomerPayments({
        customerId,
        today,
        status,
        sort,
        search: search || undefined,
        page,
        limit: LIST_PAGE_SIZE,
      })

      if ("error" in response) return response

      return {
        data: response.data.map(revivePayment),
        total: response.total,
        page,
        limit: LIST_PAGE_SIZE,
      }
    },
    getNextPageParam: nextPageFromTotal,
    select: selectPayments,
    getId: getPaymentId,
  })

  const motion = useRowMotion(rows, getPaymentId, listKey)

  const totalsQuery = useQuery({
    queryKey: paymentsKeys.totals(customerId, search),
    queryFn: async () => {
      const response = await getCustomerPaymentTotals({
        customerId,
        today,
        search: search || undefined,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    staleTime: PAYMENTS_STALE_TIME_MS,
  })

  const {
    data: permissions,
    error: errorPermissions,
    isLoading: isLoadingEventPermissions,
  } = useQuery({
    queryKey: eventsKeys.permissions,
    queryFn: async () => {
      const response = await getEventPermissions()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  /** Booking a payment is a transaction, so it follows the transaction
   * permission rather than the event one. */
  const {
    data: transactionPermissions,
    isLoading: isLoadingTransactionPermissions,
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

  /** Payments move money, so events, finances and reports all go stale. */
  function invalidateAll() {
    // Shared scheduler: the realtime echo of this write joins the same round.
    scheduleInvalidation(queryClient, [
      paymentsKeys.all,
      eventsKeys.all,
      transactionsKeys.all,
    ])
  }

  const createMutation = useMutation({
    mutationFn: async (variables: CreateCustomerPaymentInput) => {
      const response = await createCustomerPayment(variables)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateAll,
  })

  const payMutation = useMutation({
    mutationFn: async (variables: PayPaymentVariables) => {
      const response = await payEventInstallment(variables)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateAll,
  })

  /** One transaction per installment, all or nothing on the server. */
  const payManyMutation = useMutation({
    mutationFn: async (variables: PayManyPaymentsVariables) => {
      const response = await payEventInstallments(variables)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    // A refused batch names a row that changed under the viewer; the list
    // refreshes either way so the next try starts from what the server has.
    onSettled: invalidateAll,
  })

  const unpayMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await unpayEventInstallment({ id })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateAll,
  })

  const updateMutation = useMutation({
    mutationFn: async (variables: UpdatePaymentVariables) => {
      const response = await updateEventInstallment(variables)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateAll,
  })

  /** Collapses the removed rows, then refreshes so the data drops them. */
  function settleDelete(ids: string[]) {
    motion.exit(ids)
    invalidateAll()
  }

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await deleteEventInstallment({ id })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: (_data, id) => settleDelete([id]),
  })

  /**
   * One-off payments are transactions, removed through their event. The row id
   * is the transaction id, and it has to travel: an imported event can hold
   * several one-off payments, and the event alone would not say which.
   */
  /** A settled payment booked on the customer alone, with no event to go
   * through. */
  const deleteCustomerMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await deleteCustomerPayment({ id })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: (_data, id) => settleDelete([id]),
  })

  const deleteDirectMutation = useMutation({
    mutationFn: async (variables: { id: string; eventId: string }) => {
      const response = await deleteEventPayment({
        id: variables.eventId,
        transactionId: variables.id,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: (_data, variables) => settleDelete([variables.id]),
  })

  /**
   * Each row goes through the action its kind asks for, one after the other,
   * so a failure halfway leaves the rest untouched and reported.
   */
  const deleteManyMutation = useMutation({
    mutationFn: async (payments: CustomerPayment[]) => {
      for (const payment of payments) {
        const response =
          payment.source === "direct" && payment.eventId
            ? await deleteEventPayment({
                id: payment.eventId,
                transactionId: payment.id,
              })
            : payment.source === "direct"
              ? await deleteCustomerPayment({ id: payment.id })
              : await deleteEventInstallment({ id: payment.id })

        if ("error" in response) {
          throw new Error(response.error)
        }

        // Row by row, so a failure halfway collapses only what is gone.
        motion.exit([payment.id])
      }
    },
    onSettled: invalidateAll,
  })

  const totals = totalsQuery.data ?? EMPTY_TOTALS

  return {
    ...list,
    payments: motion.rows,
    motion,
    query: listQuery,
    listKey,
    total: total ?? 0,
    isLoading: listQuery.isLoading,
    isFetching: listQuery.isFetching,
    error: listQuery.error,
    refetch: () => void listQuery.refetch(),
    totals,
    isLoadingTotals: totalsQuery.isLoading,
    permissions: {
      canUpdate: permissions?.canUpdate ?? false,
      canDelete: permissions?.canDelete ?? false,
      // A payment with no event behind it is governed by the transaction
      // permission, the way its server actions are.
      canCreate: transactionPermissions?.canCreate ?? false,
      canUpdateUnlinked: transactionPermissions?.canUpdate ?? false,
      canDeleteUnlinked: transactionPermissions?.canDelete ?? false,
    },
    // The header reads these to decide what to render, so the page has to
    // wait for them: a button that arrives after the list is already on screen
    // reads as the page changing its mind.
    isLoadingPermissions:
      isLoadingEventPermissions || isLoadingTransactionPermissions,
    errorPermissions,
    createMutation,
    payMutation,
    payManyMutation,
    unpayMutation,
    updateMutation,
    deleteMutation,
    deleteDirectMutation,
    deleteCustomerMutation,
    deleteManyMutation,
  }
}

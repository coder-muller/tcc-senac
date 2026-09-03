"use client"

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import type {
  CustomerPayment,
  CustomerPaymentCursor,
  CustomerPaymentEventCursor,
  CustomerPaymentEventGroup,
  CustomerPaymentGroup,
  CustomerPaymentStatus,
  CustomerPaymentTotals,
} from "@/lib/payments"
import { eventsKeys } from "@/hooks/use-events"
import { transactionsKeys } from "@/hooks/use-transactions"
import { deleteEventInstallment } from "@/server/events/delete-event-installment"
import { deleteEventPayment } from "@/server/events/delete-event-payment"
import { getEventPermissions } from "@/server/events/get-event-permissions"
import { payEventInstallment } from "@/server/events/pay-event-installment"
import { unpayEventInstallment } from "@/server/events/unpay-event-installment"
import { updateEventInstallment } from "@/server/events/update-event-installment"
import { createCustomerPayment } from "@/server/payments/create-customer-payment"
import { deleteCustomerPayment } from "@/server/payments/delete-customer-payment"
import { getCustomerPayments } from "@/server/payments/get-customer-payments"
import { getCustomerPaymentsByEvent } from "@/server/payments/get-customer-payments-by-event"
import { getCustomerPaymentTotals } from "@/server/payments/get-customer-payment-totals"
import { getTransactionPermissions } from "@/server/transactions/get-transaction-permissions"
import type { CreateCustomerPaymentInput } from "@/server/payments/customer-payment-schema"

export const paymentsKeys = {
  all: ["payments"] as const,
  customer: (customerId: string) =>
    ["payments", "customer", customerId] as const,
  status: (customerId: string, status: CustomerPaymentStatus, search: string) =>
    ["payments", "customer", customerId, "status", status, search] as const,
  events: (customerId: string, search: string) =>
    ["payments", "customer", customerId, "events", search] as const,
  totals: (customerId: string, search: string) =>
    ["payments", "customer", customerId, "totals", search] as const,
}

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
  }
}

function reviveEventGroup(
  group: CustomerPaymentEventGroup
): CustomerPaymentEventGroup {
  return {
    ...group,
    eventStart: new Date(group.eventStart),
    eventCanceledAt: group.eventCanceledAt
      ? new Date(group.eventCanceledAt)
      : null,
    payments: group.payments.map(revivePayment),
  }
}

export type PayPaymentVariables = {
  id: string
  occurredOn: string
  amount: string
  paymentMethod: CustomerPayment["paymentMethod"]
}

export type UpdatePaymentVariables = {
  id: string
  dueDate: string
  amount: string
}

export type CustomerPaymentSection = {
  payments: CustomerPayment[]
  isLoading: boolean
  error: unknown
  refetch: () => void
  hasMore: boolean
  isFetchingMore: boolean
  fetchMore: () => void
}

type UseCustomerPaymentsOptions = {
  enabled: boolean
  group: CustomerPaymentGroup
  search: string
  /** Date-only "today" from the viewer's clock, so overdue matches their day. */
  today: string
}

function useStatusSection(
  customerId: string,
  status: CustomerPaymentStatus,
  { enabled, search, today }: Omit<UseCustomerPaymentsOptions, "group">
): CustomerPaymentSection {
  const query = useInfiniteQuery({
    queryKey: paymentsKeys.status(customerId, status, search),
    queryFn: async ({ pageParam }) => {
      const response = await getCustomerPayments({
        customerId,
        today,
        status,
        search: search || undefined,
        cursor: pageParam ?? null,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return {
        data: response.data.map(revivePayment),
        nextCursor: response.nextCursor,
      }
    },
    initialPageParam: null as CustomerPaymentCursor | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled,
    staleTime: PAYMENTS_STALE_TIME_MS,
  })

  return {
    payments: query.data?.pages.flatMap((page) => page.data) ?? [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: () => void query.refetch(),
    hasMore: query.hasNextPage ?? false,
    isFetchingMore: query.isFetchingNextPage,
    fetchMore: () => void query.fetchNextPage(),
  }
}

export function useCustomerPayments(
  customerId: string,
  { enabled, group, search, today }: UseCustomerPaymentsOptions
) {
  const queryClient = useQueryClient()
  const byDue = group === "due"
  const sectionOptions = { enabled: enabled && byDue, search, today }

  const overdue = useStatusSection(customerId, "overdue", sectionOptions)
  const upcoming = useStatusSection(customerId, "upcoming", sectionOptions)
  const paid = useStatusSection(customerId, "paid", sectionOptions)

  const eventsQuery = useInfiniteQuery({
    queryKey: paymentsKeys.events(customerId, search),
    queryFn: async ({ pageParam }) => {
      const response = await getCustomerPaymentsByEvent({
        customerId,
        today,
        search: search || undefined,
        cursor: pageParam ?? null,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return {
        data: response.data.map(reviveEventGroup),
        unlinked: response.unlinked.map(revivePayment),
        nextCursor: response.nextCursor,
      }
    },
    initialPageParam: null as CustomerPaymentEventCursor | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: enabled && !byDue,
    staleTime: PAYMENTS_STALE_TIME_MS,
  })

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
    enabled,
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
    enabled,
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
    enabled,
  })

  /** Payments move money, so events, finances and reports all go stale. */
  function invalidateAll() {
    void queryClient.invalidateQueries({ queryKey: paymentsKeys.all })
    void queryClient.invalidateQueries({ queryKey: eventsKeys.all })
    void queryClient.invalidateQueries({ queryKey: transactionsKeys.all })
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
    onSuccess: invalidateAll,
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
    onSuccess: invalidateAll,
  })

  const totals = totalsQuery.data ?? EMPTY_TOTALS

  return {
    sections: { overdue, upcoming, paid },
    totals,
    isLoadingTotals: totalsQuery.isLoading,
    eventGroups: eventsQuery.data?.pages.flatMap((page) => page.data) ?? [],
    // Only the last page carries them, so the card lands after every event.
    unlinkedPayments:
      eventsQuery.data?.pages[eventsQuery.data.pages.length - 1]?.unlinked ??
      [],
    isLoadingEvents: eventsQuery.isLoading,
    errorEvents: eventsQuery.error,
    refetchEvents: () => void eventsQuery.refetch(),
    hasMoreEvents: eventsQuery.hasNextPage ?? false,
    isFetchingMoreEvents: eventsQuery.isFetchingNextPage,
    fetchMoreEvents: () => void eventsQuery.fetchNextPage(),
    permissions: {
      canUpdate: permissions?.canUpdate ?? false,
      canDelete: permissions?.canDelete ?? false,
      // A payment with no event behind it is governed by the transaction
      // permission, the way its server actions are.
      canCreate: transactionPermissions?.canCreate ?? false,
      canUpdateUnlinked: transactionPermissions?.canUpdate ?? false,
      canDeleteUnlinked: transactionPermissions?.canDelete ?? false,
    },
    // The toolbar reads these to decide what to render, so the panel has to
    // wait for them: a button that arrives after the list is already on screen
    // reads as the page changing its mind.
    isLoadingPermissions:
      isLoadingEventPermissions || isLoadingTransactionPermissions,
    errorPermissions,
    createMutation,
    payMutation,
    unpayMutation,
    updateMutation,
    deleteMutation,
    deleteDirectMutation,
    deleteCustomerMutation,
  }
}

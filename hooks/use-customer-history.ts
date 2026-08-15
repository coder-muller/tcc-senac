"use client"

import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { createCustomerHistory } from "@/server/customers/create-customer-history"
import { deleteCustomerHistory } from "@/server/customers/delete-customer-history"
import { getCustomerHistory } from "@/server/customers/get-customer-history"
import { updateCustomerHistory } from "@/server/customers/update-customer-history"
import type {
  CreateCustomerHistoryInput,
  CustomerHistoryCursor,
  CustomerHistoryEntry,
  UpdateCustomerHistoryInput,
} from "@/server/customers/customer-history-schema"

import { customersKeys } from "./use-customers"

const HISTORY_STALE_TIME_MS = 30_000

function reviveEntry(entry: CustomerHistoryEntry): CustomerHistoryEntry {
  return {
    ...entry,
    createdAt: new Date(entry.createdAt),
    updatedAt: new Date(entry.updatedAt),
  }
}

function reviveCursor(
  cursor: CustomerHistoryCursor | null
): CustomerHistoryCursor | null {
  if (!cursor) return null

  return {
    ...cursor,
    createdAt: new Date(cursor.createdAt),
  }
}

export function useCustomerHistory(customerId: string) {
  const queryClient = useQueryClient()
  const historyKey = customersKeys.history(customerId)

  const query = useInfiniteQuery({
    queryKey: historyKey,
    queryFn: async ({ pageParam }) => {
      const response = await getCustomerHistory(
        pageParam ? { customerId, cursor: pageParam } : { customerId }
      )

      if ("error" in response) {
        throw new Error(response.error)
      }

      return {
        data: response.data.map(reviveEntry),
        nextCursor: reviveCursor(response.nextCursor),
      }
    },
    initialPageParam: undefined as CustomerHistoryCursor | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: HISTORY_STALE_TIME_MS,
  })

  function invalidateHistory() {
    return queryClient.invalidateQueries({ queryKey: historyKey })
  }

  const createMutation = useMutation({
    mutationFn: async (
      input: Omit<CreateCustomerHistoryInput, "customerId">
    ) => {
      const response = await createCustomerHistory({ ...input, customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return reviveEntry(response.data)
    },
    onSuccess: () => invalidateHistory(),
  })

  const updateMutation = useMutation({
    mutationFn: async (
      input: Omit<UpdateCustomerHistoryInput, "customerId">
    ) => {
      const response = await updateCustomerHistory({ ...input, customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return reviveEntry(response.data)
    },
    onSuccess: () => invalidateHistory(),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await deleteCustomerHistory({ id, customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () => invalidateHistory(),
  })

  const entries = query.data?.pages.flatMap((page) => page.data) ?? []

  return {
    entries,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    hasMore: query.hasNextPage ?? false,
    isFetchingMore: query.isFetchingNextPage,
    fetchMore: query.fetchNextPage,
    createHistory: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateHistory: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteHistory: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  }
}

"use client"

import { useMemo } from "react"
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

import { flattenListPages } from "@/lib/list-page"
import { organizationStorageKeys } from "@/hooks/organization-storage-keys"
import { customersKeys } from "./use-customers"

const HISTORY_STALE_TIME_MS = 30_000

type HistoryPage = {
  data: CustomerHistoryEntry[]
  nextCursor: CustomerHistoryCursor | null
}

const EMPTY_ENTRIES: CustomerHistoryEntry[] = []

function selectEntries(page: HistoryPage) {
  return page.data
}

function getEntryId(entry: CustomerHistoryEntry) {
  return entry.id
}

function reviveEntry(entry: CustomerHistoryEntry): CustomerHistoryEntry {
  return {
    ...entry,
    createdAt: new Date(entry.createdAt),
    updatedAt: new Date(entry.updatedAt),
    attachments: entry.attachments ?? [],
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

  function refreshHistory() {
    return queryClient.invalidateQueries({ queryKey: historyKey })
  }

  /** Refreshes the thread and what its attachments touch. */
  function refresh() {
    void refreshHistory()
    void queryClient.invalidateQueries({
      queryKey: customersKeys.documents(customerId),
    })
    void queryClient.invalidateQueries({
      queryKey: organizationStorageKeys.all,
    })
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
    // No refresh here: the page marks the new entry as entering first, then
    // calls `refresh`, so it expands as it arrives.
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
    onSuccess: () => refresh(),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await deleteCustomerHistory({ id, customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    // No refresh here: the page starts the entry's exit first.
  })

  const entries = useMemo(
    () =>
      query.data
        ? flattenListPages(query.data.pages, selectEntries, getEntryId)
        : EMPTY_ENTRIES,
    [query.data]
  )

  return {
    query,
    entries,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    hasMore: query.hasNextPage,
    refresh,
    createHistory: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateHistory: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteHistory: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  }
}

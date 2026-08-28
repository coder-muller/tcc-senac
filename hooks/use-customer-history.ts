"use client"

import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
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

import { organizationStorageKeys } from "@/hooks/organization-storage-keys"
import { customersKeys } from "./use-customers"

const HISTORY_STALE_TIME_MS = 30_000

type HistoryPage = {
  data: CustomerHistoryEntry[]
  nextCursor: CustomerHistoryCursor | null
}

function reviveEntry(entry: CustomerHistoryEntry): CustomerHistoryEntry {
  return {
    ...entry,
    toothFdi: entry.toothFdi ?? null,
    toothSurfaces: entry.toothSurfaces ?? [],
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

export function useCustomerHistory(
  customerId: string,
  options?: { toothFdi?: string; enabled?: boolean }
) {
  const queryClient = useQueryClient()
  const toothFdi = options?.toothFdi
  const historyKey = toothFdi
    ? ([...customersKeys.history(customerId), toothFdi] as const)
    : customersKeys.history(customerId)

  const query = useInfiniteQuery({
    queryKey: historyKey,
    enabled: options?.enabled ?? true,
    queryFn: async ({ pageParam }) => {
      const response = await getCustomerHistory(
        pageParam
          ? { customerId, toothFdi, cursor: pageParam }
          : { customerId, toothFdi }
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
    queryClient.setQueryData<
      InfiniteData<HistoryPage, CustomerHistoryCursor | undefined>
    >(historyKey, (data) => {
      if (!data) return data

      return {
        pages: data.pages.slice(0, 1),
        pageParams: data.pageParams.slice(0, 1),
      }
    })

    return queryClient.invalidateQueries({
      queryKey: customersKeys.history(customerId),
    })
  }

  function refreshHistoryAndDocuments() {
    void refreshHistory()
    void queryClient.invalidateQueries({
      queryKey: customersKeys.odontogram(customerId),
    })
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
    onSuccess: () => refreshHistoryAndDocuments(),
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
    onSuccess: () => refreshHistoryAndDocuments(),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await deleteCustomerHistory({ id, customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () => refreshHistoryAndDocuments(),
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

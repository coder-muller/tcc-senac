"use client"

import { useEffect } from "react"
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import { completeUpload } from "@/server/documents/complete-upload"
import { createUploadUrl } from "@/server/documents/create-upload-url"
import { deleteDocument } from "@/server/documents/delete-document"
import { deleteDocuments } from "@/server/documents/delete-documents"
import { getCustomerDocuments } from "@/server/documents/get-customer-documents"
import { getDocumentUrl } from "@/server/documents/get-document-url"
import { updateDocumentLabel } from "@/server/documents/update-document-label"
import {
  customerDocumentFilters,
  customerDocumentSorts,
  DOCUMENTS_PAGE_SIZE,
  type CompleteUploadInput,
  type CreateUploadUrlInput,
  type CustomerDocumentListItem,
  type GetDocumentUrlInput,
  type PaginatedDocuments,
  type UpdateDocumentLabelInput,
} from "@/server/documents/document-schema"

import { organizationStorageKeys } from "@/hooks/organization-storage-keys"
import { searchKeys } from "@/hooks/use-global-search"
import { customersKeys } from "./use-customers"
import { useListSearchParams } from "./use-list-search-params"

function reviveDocument(
  document: CustomerDocumentListItem
): CustomerDocumentListItem {
  return {
    ...document,
    createdAt: new Date(document.createdAt),
    updatedAt: new Date(document.updatedAt),
  }
}

export function useCustomerDocuments(customerId: string) {
  const queryClient = useQueryClient()
  const list = useListSearchParams({
    filters: customerDocumentFilters,
    defaultFilter: "all",
    sorts: customerDocumentSorts,
    defaultSort: "recent",
  })
  const { search, filter: type, sort, page } = list
  const limit = DOCUMENTS_PAGE_SIZE
  const documentsKey = [
    ...customersKeys.documents(customerId),
    { search, type, sort, page },
  ] as const

  const query = useQuery({
    queryKey: documentsKey,
    queryFn: async () => {
      const response = await getCustomerDocuments({
        customerId,
        type,
        sort,
        search: search || undefined,
        page,
        limit,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return {
        data: response.data.map(reviveDocument),
        total: response.total,
      }
    },
    placeholderData: keepPreviousData,
  })

  const total = query.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const isPageOutOfRange =
    query.data != null && !query.isPlaceholderData && page > totalPages

  useEffect(() => {
    if (!isPageOutOfRange) return
    list.clampPage(totalPages)
    // clampPage is derived from the current URL; omit to avoid loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clamp only when the range changes
  }, [isPageOutOfRange, totalPages])

  function invalidateDocuments() {
    return Promise.all([
      queryClient.invalidateQueries({
        queryKey: customersKeys.documents(customerId),
      }),
      queryClient.invalidateQueries({
        queryKey: customersKeys.history(customerId),
      }),
      queryClient.invalidateQueries({
        queryKey: customersKeys.lists(),
      }),
      queryClient.invalidateQueries({
        queryKey: organizationStorageKeys.all,
      }),
      queryClient.invalidateQueries({ queryKey: searchKeys.all }),
    ])
  }

  const createUploadUrlMutation = useMutation({
    mutationFn: async (input: Omit<CreateUploadUrlInput, "customerId">) => {
      const response = await createUploadUrl({ ...input, customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  const completeUploadMutation = useMutation({
    mutationFn: async (input: Omit<CompleteUploadInput, "customerId">) => {
      const response = await completeUpload({ ...input, customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return reviveDocument(response.data)
    },
    onSuccess: async () => {
      await invalidateDocuments()
      if (page !== 1) list.setPage(1)
    },
  })

  const getUrlMutation = useMutation({
    mutationFn: async (input: Omit<GetDocumentUrlInput, "customerId">) => {
      const response = await getDocumentUrl({ ...input, customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  const updateLabelMutation = useMutation({
    mutationFn: async (input: Omit<UpdateDocumentLabelInput, "customerId">) => {
      const response = await updateDocumentLabel({ ...input, customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return reviveDocument(response.data)
    },
    onSuccess: (document) => {
      queryClient.setQueryData<PaginatedDocuments>(documentsKey, (current) => {
        if (!current) return current

        return {
          ...current,
          data: current.data.map((item) =>
            item.id === document.id ? { ...item, ...document } : item
          ),
        }
      })
      void queryClient.invalidateQueries({
        queryKey: organizationStorageKeys.all,
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await deleteDocument({ id, customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return id
    },
    onSuccess: () => invalidateDocuments(),
  })

  /** One transaction for the whole batch: all the documents go, or none. */
  const deleteManyMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const response = await deleteDocuments({ ids, customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSettled: () => invalidateDocuments(),
  })

  return {
    ...list,
    documents: query.data?.data,
    total,
    limit,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isPlaceholder: query.isPlaceholderData,
    error: query.error,
    refetch: () => void query.refetch(),
    createUploadUrl: createUploadUrlMutation.mutateAsync,
    completeUpload: completeUploadMutation.mutateAsync,
    getDocumentUrl: getUrlMutation.mutateAsync,
    updateLabel: updateLabelMutation.mutateAsync,
    deleteDocument: deleteMutation.mutateAsync,
    deleteMutation,
    deleteManyMutation,
  }
}

export function useCustomerDocumentLibrary(
  customerId: string,
  enabled: boolean
) {
  return useQuery({
    queryKey: customersKeys.documentLibrary(customerId),
    enabled,
    queryFn: async () => {
      const response = await getCustomerDocuments({
        customerId,
        page: 1,
        limit: 100,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return {
        data: response.data.map(reviveDocument),
        total: response.total,
      }
    },
  })
}

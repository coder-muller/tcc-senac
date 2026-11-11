"use client"

import {
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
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
  type CompleteUploadInput,
  type CreateUploadUrlInput,
  type CustomerDocumentListItem,
  type GetDocumentUrlInput,
  type PaginatedDocuments,
  type UpdateDocumentLabelInput,
} from "@/server/documents/document-schema"

import { useInfiniteList } from "@/hooks/use-infinite-list"
import { LIST_PAGE_SIZE, nextPageFromTotal } from "@/lib/list-page"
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

type DocumentsPage = PaginatedDocuments & { page: number; limit: number }

function selectDocuments(page: DocumentsPage) {
  return page.data
}

function getDocumentId(document: CustomerDocumentListItem) {
  return document.id
}

export function useCustomerDocuments(customerId: string) {
  const queryClient = useQueryClient()
  const list = useListSearchParams({
    filters: customerDocumentFilters,
    defaultFilter: "all",
    sorts: customerDocumentSorts,
    defaultSort: "recent",
  })
  const { search, filter: type, sort } = list
  const limit = LIST_PAGE_SIZE
  const documentsKey = [
    ...customersKeys.documents(customerId),
    { search, type, sort },
  ] as const

  const { query, rows, total } = useInfiniteList({
    queryKey: documentsKey,
    fetchPage: async (page): Promise<DocumentsPage | { error: string }> => {
      const response = await getCustomerDocuments({
        customerId,
        type,
        sort,
        search: search || undefined,
        page,
        limit,
      })

      if ("error" in response) return response

      return {
        data: response.data.map(reviveDocument),
        total: response.total,
        page,
        limit,
      }
    },
    getNextPageParam: nextPageFromTotal,
    select: selectDocuments,
    getId: getDocumentId,
  })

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
    // No refresh here: the page marks the new row as entering first, then
    // calls `refreshDocuments`, so the row expands as it arrives.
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
      queryClient.setQueryData<InfiniteData<DocumentsPage, number>>(
        documentsKey,
        (current) => {
          if (!current) return current

          return {
            ...current,
            pages: current.pages.map((page) => ({
              ...page,
              data: page.data.map((item) =>
                item.id === document.id ? { ...item, ...document } : item
              ),
            })),
          }
        }
      )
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
    // No refresh here: the page starts the row's exit first, then calls
    // `refreshDocuments`, so the row collapses instead of vanishing.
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
  })

  return {
    ...list,
    query,
    documents: rows,
    total,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    refetch: () => void query.refetch(),
    refreshDocuments: invalidateDocuments,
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

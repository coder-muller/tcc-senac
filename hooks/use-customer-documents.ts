"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { completeUpload } from "@/server/documents/complete-upload"
import { createUploadUrl } from "@/server/documents/create-upload-url"
import { deleteDocument } from "@/server/documents/delete-document"
import { getCustomerDocuments } from "@/server/documents/get-customer-documents"
import { getDocumentUrl } from "@/server/documents/get-document-url"
import { updateDocumentLabel } from "@/server/documents/update-document-label"
import type {
  CompleteUploadInput,
  CreateUploadUrlInput,
  CustomerDocumentListItem,
  GetDocumentUrlInput,
  UpdateDocumentLabelInput,
} from "@/server/documents/document-schema"

import { customersKeys } from "./use-customers"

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
  const documentsKey = customersKeys.documents(customerId)

  const query = useQuery({
    queryKey: documentsKey,
    queryFn: async () => {
      const response = await getCustomerDocuments({ customerId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data.map(reviveDocument)
    },
  })

  function invalidateDocuments() {
    return queryClient.invalidateQueries({ queryKey: documentsKey })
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
    onSuccess: (document) => {
      queryClient.setQueryData<CustomerDocumentListItem[]>(
        documentsKey,
        (current) => {
          if (!current) return [document]
          if (current.some((item) => item.id === document.id)) {
            return current
          }
          return [document, ...current]
        }
      )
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
      queryClient.setQueryData<CustomerDocumentListItem[]>(
        documentsKey,
        (current) =>
          current?.map((item) => (item.id === document.id ? document : item))
      )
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
    onSuccess: (id) => {
      queryClient.setQueryData<CustomerDocumentListItem[]>(
        documentsKey,
        (current) => current?.filter((item) => item.id !== id)
      )
    },
  })

  return {
    documents: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
    invalidateDocuments,
    createUploadUrl: createUploadUrlMutation.mutateAsync,
    completeUpload: completeUploadMutation.mutateAsync,
    getDocumentUrl: getUrlMutation.mutateAsync,
    updateLabel: updateLabelMutation.mutateAsync,
    deleteDocument: deleteMutation.mutateAsync,
    deletingDocumentId: deleteMutation.isPending
      ? (deleteMutation.variables ?? null)
      : null,
  }
}

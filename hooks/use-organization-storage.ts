"use client"

import { useEffect } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { organizationStorageKeys } from "@/hooks/organization-storage-keys"
import { customersKeys } from "@/hooks/use-customers"
import { deleteDocument } from "@/server/documents/delete-document"
import { getDocumentUrl } from "@/server/documents/get-document-url"
import { getOrganizationStorage } from "@/server/documents/get-organization-storage"
import { updateDocumentLabel } from "@/server/documents/update-document-label"
import {
  DOCUMENTS_PAGE_SIZE,
  type GetDocumentUrlInput,
  type OrganizationStorage,
  type OrganizationStorageDocument,
  type UpdateDocumentLabelInput,
} from "@/server/documents/document-schema"

function reviveDocument(
  document: OrganizationStorageDocument
): OrganizationStorageDocument {
  return {
    ...document,
    createdAt: new Date(document.createdAt),
    updatedAt: new Date(document.updatedAt),
  }
}

function parsePage(value: string | null): number {
  const page = Number(value)
  if (!Number.isInteger(page) || page < 1) return 1
  return page
}

export function useOrganizationStorage(options?: { enabled?: boolean }) {
  const queryClient = useQueryClient()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const page = parsePage(searchParams.get("page"))
  const limit = DOCUMENTS_PAGE_SIZE
  const enabled = options?.enabled ?? true
  const storageKey = organizationStorageKeys.list(page)

  const query = useQuery({
    queryKey: storageKey,
    enabled,
    queryFn: async () => {
      const response = await getOrganizationStorage({ page, limit })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return {
        ...response,
        data: response.data.map(reviveDocument),
      }
    },
  })

  const total = query.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const isPageOutOfRange = query.data != null && page > totalPages

  function replacePage(nextPage: number) {
    const params = new URLSearchParams(searchParams.toString())

    if (nextPage > 1) params.set("page", String(nextPage))
    else params.delete("page")

    const queryString = params.toString()
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    })
  }

  useEffect(() => {
    if (!enabled || query.isLoading || !isPageOutOfRange) return
    replacePage(totalPages)
    // replacePage is derived from the current URL; omit to avoid loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clamp only when page/totalPages change
  }, [enabled, isPageOutOfRange, query.isLoading, totalPages])

  function invalidateStorage() {
    return queryClient.invalidateQueries({
      queryKey: organizationStorageKeys.all,
    })
  }

  function invalidateCustomerDocuments(customerId: string) {
    return queryClient.invalidateQueries({
      queryKey: customersKeys.documents(customerId),
    })
  }

  const getUrlMutation = useMutation({
    mutationFn: async (input: GetDocumentUrlInput) => {
      const response = await getDocumentUrl(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  const updateLabelMutation = useMutation({
    mutationFn: async (input: UpdateDocumentLabelInput) => {
      const response = await updateDocumentLabel(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: (document) => {
      queryClient.setQueryData<OrganizationStorage>(storageKey, (current) => {
        if (!current) return current

        return {
          ...current,
          data: current.data.map((item) =>
            item.id === document.id
              ? reviveDocument({ ...item, ...document })
              : item
          ),
        }
      })
      void invalidateCustomerDocuments(document.customerId)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (input: { id: string; customerId: string }) => {
      const response = await deleteDocument(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return input
    },
    onSuccess: (input) => {
      void invalidateStorage()
      void invalidateCustomerDocuments(input.customerId)
      void queryClient.invalidateQueries({
        queryKey: customersKeys.lists(),
      })
    },
  })

  return {
    documents: query.data?.data ?? [],
    usedBytes: query.data?.usedBytes ?? 0,
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
    handlePageChange: replacePage,
    isLoading: query.isLoading || isPageOutOfRange,
    isFetching: query.isFetching || isPageOutOfRange,
    error: query.error,
    refetch: query.refetch,
    getDocumentUrl: getUrlMutation.mutateAsync,
    updateLabel: updateLabelMutation.mutateAsync,
    deleteDocument: deleteMutation.mutateAsync,
    deletingDocumentId: deleteMutation.isPending
      ? (deleteMutation.variables?.id ?? null)
      : null,
  }
}

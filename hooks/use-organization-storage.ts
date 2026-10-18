"use client"

import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import { organizationStorageKeys } from "@/hooks/organization-storage-keys"
import { DEFAULT_STORAGE_LIMIT_BYTES } from "@/lib/storage/storage-limit"
import { searchKeys } from "@/hooks/use-global-search"
import { customersKeys } from "@/hooks/use-customers"
import { deleteDocument } from "@/server/documents/delete-document"
import { deleteDocuments } from "@/server/documents/delete-documents"
import { getDocumentUrl } from "@/server/documents/get-document-url"
import { getOrganizationStorage } from "@/server/documents/get-organization-storage"
import { updateDocumentLabel } from "@/server/documents/update-document-label"
import {
  customerDocumentFilters,
  DOCUMENTS_PAGE_SIZE,
  organizationStorageSorts,
  type CustomerDocumentFilter,
  type GetDocumentUrlInput,
  type OrganizationStorage,
  type OrganizationStorageDocument,
  type OrganizationStorageSort,
  type UpdateDocumentLabelInput,
} from "@/server/documents/document-schema"

const SEARCH_DEBOUNCE_MS = 300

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

function parseSearch(value: string | null): string {
  return value?.trim() ?? ""
}

function parseType(value: string | null): CustomerDocumentFilter {
  const type = customerDocumentFilters.find((filter) => filter === value)
  return type ?? "all"
}

function parseSort(value: string | null): OrganizationStorageSort {
  const sort = organizationStorageSorts.find((option) => option === value)
  return sort ?? "size"
}

type OrganizationStorageListParams = {
  q?: string
  type?: CustomerDocumentFilter
  sort?: OrganizationStorageSort
  page?: number
}

export function useOrganizationStorage(options?: { enabled?: boolean }) {
  const queryClient = useQueryClient()
  const searchParams = useSearchParams()
  const enabled = options?.enabled ?? true
  const limit = DOCUMENTS_PAGE_SIZE
  const search = parseSearch(searchParams.get("q"))
  const type = parseType(searchParams.get("type"))
  const sort = parseSort(searchParams.get("sort"))
  const page = parsePage(searchParams.get("page"))
  const storageKey = organizationStorageKeys.list({
    search,
    type,
    sort,
    page,
    limit,
  })

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  // The History API skips the RSC round trip: `useSearchParams` picks the
  // change up at once and the query refetches while the previous rows stay
  // on screen. Paging earns a history entry; search, filter and sort only
  // rewrite the current one.
  function replaceListParams(
    next: OrganizationStorageListParams,
    { push = Object.keys(next).every((key) => key === "page") } = {}
  ) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextType = next.type !== undefined ? next.type : type
    const nextSort = next.sort !== undefined ? next.sort : sort
    const nextPage = next.page !== undefined ? next.page : page

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    if (nextType !== "all") params.set("type", nextType)
    else params.delete("type")

    if (nextSort !== "size") params.set("sort", nextSort)
    else params.delete("sort")

    if (nextPage > 1) params.set("page", String(nextPage))
    else params.delete("page")

    const url = new URL(window.location.href)
    url.search = params.toString()

    if (push) {
      window.history.pushState(null, "", url)
    } else {
      window.history.replaceState(null, "", url)
    }
  }

  const replaceListParamsRef = useRef(replaceListParams)

  useEffect(() => {
    replaceListParamsRef.current = replaceListParams
  })

  useEffect(() => {
    if (searchInput === search) return

    if (searchInput === "") {
      replaceListParams({ q: "", page: 1 })
      return
    }

    const timeoutId = window.setTimeout(() => {
      // Through the ref: a filter or sort picked while the timer ran must
      // not be undone by the snapshot this effect closed over.
      replaceListParamsRef.current({ q: searchInput.trim(), page: 1 })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
    // Only react to searchInput. When `search` changes from the URL, render
    // sync updates searchInput; including `search` here would push the stale
    // input back into the URL on back/forward navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce only on searchInput
  }, [searchInput])

  const query = useQuery({
    queryKey: storageKey,
    enabled,
    queryFn: async () => {
      const response = await getOrganizationStorage({
        search,
        type,
        sort,
        page,
        limit,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return {
        ...response,
        data: response.data.map(reviveDocument),
      }
    },
    placeholderData: keepPreviousData,
  })

  const total = query.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))
  // Placeholder rows carry the previous query's total; clamping on it
  // would rewrite a URL the user just restored with Back.
  const isPageOutOfRange =
    query.data != null && !query.isPlaceholderData && page > totalPages

  useEffect(() => {
    if (!enabled || query.isLoading || !isPageOutOfRange) return
    replaceListParams({ page: totalPages }, { push: false })
    // replaceListParams is derived from the current URL; omit to avoid loops.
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

  function handleSearchChange(value: string) {
    setSearchInput(value)
  }

  function handleTypeChange(value: CustomerDocumentFilter) {
    replaceListParams({ type: value, page: 1 })
  }

  function handleSortChange(value: OrganizationStorageSort) {
    replaceListParams({ sort: value, page: 1 })
  }

  // Sort is a preference, not a filter; clearing leaves it alone.
  function clearListFilters() {
    replaceListParams({ q: "", type: "all", page: 1 })
  }

  function handlePageChange(nextPage: number) {
    replaceListParams({ page: nextPage })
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

  const deleteDocumentsMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const response = await deleteDocuments({ ids })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: (_data, ids) => {
      const cached = queryClient.getQueryData<OrganizationStorage>(storageKey)
      const uniqueIds = new Set(ids)
      const customerIds = new Set<string>()
      const foundIds = new Set<string>()

      for (const document of cached?.data ?? []) {
        if (!uniqueIds.has(document.id)) continue
        customerIds.add(document.customerId)
        foundIds.add(document.id)
      }

      void invalidateStorage()
      void queryClient.invalidateQueries({
        queryKey: customersKeys.lists(),
      })
      void queryClient.invalidateQueries({ queryKey: searchKeys.all })

      for (const customerId of customerIds) {
        void invalidateCustomerDocuments(customerId)
      }

      if (foundIds.size !== uniqueIds.size) {
        void queryClient.invalidateQueries({
          queryKey: ["customers", "documents"],
        })
      }
    },
  })

  return {
    documents: query.data?.data,
    usedBytes: query.data?.usedBytes ?? 0,
    limitBytes: query.data?.limitBytes ?? DEFAULT_STORAGE_LIMIT_BYTES,
    fileCount: query.data?.fileCount ?? 0,
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
    handlePageChange,
    search,
    searchInput,
    type,
    sort,
    handleSearchChange,
    handleTypeChange,
    handleSortChange,
    clearListFilters,
    isLoading: query.isLoading || isPageOutOfRange,
    isFetching: query.isFetching || isPageOutOfRange,
    isPlaceholder: query.isPlaceholderData,
    error: query.error,
    refetch: query.refetch,
    getDocumentUrl: getUrlMutation.mutateAsync,
    updateLabel: updateLabelMutation.mutateAsync,
    deleteDocument: deleteMutation.mutateAsync,
    deletingDocumentId: deleteMutation.isPending
      ? (deleteMutation.variables?.id ?? null)
      : null,
    deleteDocumentsMutation,
  }
}

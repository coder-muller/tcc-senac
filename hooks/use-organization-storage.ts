"use client"

import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import {
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query"

import { organizationStorageKeys } from "@/hooks/organization-storage-keys"
import { useInfiniteList } from "@/hooks/use-infinite-list"
import { LIST_PAGE_SIZE, nextPageFromTotal } from "@/lib/list-page"
import { DEFAULT_STORAGE_LIMIT_BYTES } from "@/lib/storage/storage-limit"
import { searchKeys } from "@/hooks/use-global-search"
import { customersKeys } from "@/hooks/use-customers"
import { deleteDocument } from "@/server/documents/delete-document"
import { deleteDocuments } from "@/server/documents/delete-documents"
import { getDocumentUrl } from "@/server/documents/get-document-url"
import {
  getOrganizationStorage,
  type OrganizationStoragePage,
} from "@/server/documents/get-organization-storage"
import { updateDocumentLabel } from "@/server/documents/update-document-label"
import {
  customerDocumentFilters,
  organizationStorageSorts,
  type CustomerDocumentFilter,
  type GetDocumentUrlInput,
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

function selectDocuments(page: OrganizationStoragePage) {
  return page.data
}

function getDocumentId(document: OrganizationStorageDocument) {
  return document.id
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
}

export function useOrganizationStorage(options?: { enabled?: boolean }) {
  const queryClient = useQueryClient()
  const searchParams = useSearchParams()
  const enabled = options?.enabled ?? true
  const limit = LIST_PAGE_SIZE
  const search = parseSearch(searchParams.get("q"))
  const type = parseType(searchParams.get("type"))
  const sort = parseSort(searchParams.get("sort"))
  // Pages are not part of the key: they all live in one infinite query.
  const storageKey = organizationStorageKeys.list({ search, type, sort, limit })

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  // The History API skips the RSC round trip: `useSearchParams` picks the
  // change up at once and the query refetches while the previous rows stay
  // on screen. Search, filter and sort rewrite the current entry.
  function replaceListParams(next: OrganizationStorageListParams) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextType = next.type !== undefined ? next.type : type
    const nextSort = next.sort !== undefined ? next.sort : sort

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    if (nextType !== "all") params.set("type", nextType)
    else params.delete("type")

    if (nextSort !== "size") params.set("sort", nextSort)
    else params.delete("sort")

    // Old paged links: the list no longer reads it.
    params.delete("page")

    const url = new URL(window.location.href)
    url.search = params.toString()

    window.history.replaceState(null, "", url)
  }

  const replaceListParamsRef = useRef(replaceListParams)

  useEffect(() => {
    replaceListParamsRef.current = replaceListParams
  })

  useEffect(() => {
    if (searchInput === search) return

    if (searchInput === "") {
      replaceListParams({ q: "" })
      return
    }

    const timeoutId = window.setTimeout(() => {
      // Through the ref: a filter or sort picked while the timer ran must
      // not be undone by the snapshot this effect closed over.
      replaceListParamsRef.current({ q: searchInput.trim() })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
    // Only react to searchInput. When `search` changes from the URL, render
    // sync updates searchInput; including `search` here would push the stale
    // input back into the URL on back/forward navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce only on searchInput
  }, [searchInput])

  const { query, rows, first } = useInfiniteList({
    queryKey: storageKey,
    enabled,
    fetchPage: async (page) => {
      const response = await getOrganizationStorage({
        search,
        type,
        sort,
        page,
        limit,
      })

      if ("error" in response) return response

      return { ...response, data: response.data.map(reviveDocument) }
    },
    getNextPageParam: nextPageFromTotal,
    select: selectDocuments,
    getId: getDocumentId,
  })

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
    replaceListParams({ type: value })
  }

  function handleSortChange(value: OrganizationStorageSort) {
    replaceListParams({ sort: value })
  }

  // Sort is a preference, not a filter; clearing leaves it alone.
  function clearListFilters() {
    replaceListParams({ q: "", type: "all" })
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
      queryClient.setQueryData<InfiniteData<OrganizationStoragePage, number>>(
        storageKey,
        (current) => {
          if (!current) return current

          return {
            ...current,
            pages: current.pages.map((page) => ({
              ...page,
              data: page.data.map((item) =>
                item.id === document.id
                  ? reviveDocument({ ...item, ...document })
                  : item
              ),
            })),
          }
        }
      )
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
      const cached =
        queryClient.getQueryData<InfiniteData<OrganizationStoragePage, number>>(
          storageKey
        )
      const uniqueIds = new Set(ids)
      const customerIds = new Set<string>()
      const foundIds = new Set<string>()

      for (const document of cached?.pages.flatMap((page) => page.data) ?? []) {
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
    // A failure may still have removed some files (or the list was stale), so
    // refresh what the screen shows. Not awaited, to keep `exit` ahead of it.
    onError: () => {
      void invalidateStorage()
      void queryClient.invalidateQueries({
        queryKey: customersKeys.lists(),
      })
      void queryClient.invalidateQueries({ queryKey: searchKeys.all })
      void queryClient.invalidateQueries({
        queryKey: ["customers", "documents"],
      })
    },
  })

  return {
    documents: rows,
    query,
    usedBytes: first?.usedBytes ?? 0,
    limitBytes: first?.limitBytes ?? DEFAULT_STORAGE_LIMIT_BYTES,
    fileCount: first?.fileCount ?? 0,
    total: first?.total ?? 0,
    search,
    searchInput,
    type,
    sort,
    handleSearchChange,
    handleTypeChange,
    handleSortChange,
    clearListFilters,
    isLoading: query.isLoading,
    isFetching: query.isFetching && !query.isFetchingNextPage,
    // A failed next page has its own retry in the list footer.
    error: query.isFetchNextPageError ? null : query.error,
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

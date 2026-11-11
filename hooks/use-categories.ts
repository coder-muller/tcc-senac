"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { useInfiniteList } from "@/hooks/use-infinite-list"
import { LIST_PAGE_SIZE, nextPageFromTotal } from "@/lib/list-page"
import { createCategory } from "@/server/categories/create-category"
import { deleteCategory } from "@/server/categories/delete-category"
import { getCategoryPermissions } from "@/server/categories/get-category-permissions"
import { getCategories } from "@/server/categories/get-categories"
import { setDefaultCategory } from "@/server/categories/set-default-category"
import { updateCategory } from "@/server/categories/update-category"
import type {
  CategoriesPage,
  CategoryListItem,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@/server/categories/category-schema"

const SEARCH_DEBOUNCE_MS = 300

export const categoriesKeys = {
  all: ["categories"] as const,
  lists: () => ["categories", "list"] as const,
  list: (params: { search: string; limit: number }) =>
    ["categories", "list", params] as const,
  permissions: ["categories", "permissions"] as const,
}

export type UseCategoriesOptions = {
  search?: string
  /** Rows per page; the settings list keeps the default. */
  limit?: number
}

function selectCategories(page: CategoriesPage) {
  return page.data
}

function getCategoryId(category: CategoryListItem) {
  return category.id
}

function parseSearch(value: string | null): string {
  return value?.trim() ?? ""
}

export function useCategories(options: UseCategoriesOptions = {}) {
  const queryClient = useQueryClient()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const isSearchControlled = options.search !== undefined

  const limit = options.limit ?? LIST_PAGE_SIZE
  const search =
    options.search !== undefined
      ? options.search
      : parseSearch(searchParams.get("q"))

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  function replaceListParams(next: { q?: string }) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    // Old paged links: the list no longer reads it.
    params.delete("page")

    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  useEffect(() => {
    if (isSearchControlled || searchInput === search) return

    if (searchInput === "") {
      replaceListParams({ q: "" })
      return
    }

    const timeoutId = window.setTimeout(() => {
      replaceListParams({ q: searchInput.trim() })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
    // Only react to searchInput. When `search` changes from the URL, render
    // sync updates searchInput; including `search` here would push the stale
    // input back into the URL on back/forward navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce only on searchInput
  }, [searchInput, isSearchControlled])

  const {
    query: categoriesQuery,
    rows: categories,
    total,
  } = useInfiniteList({
    queryKey: categoriesKeys.list({ search, limit }),
    fetchPage: (page) => getCategories({ search, page, limit }),
    getNextPageParam: nextPageFromTotal,
    select: selectCategories,
    getId: getCategoryId,
  })

  const { data: permissions, isLoading: isLoadingPermissions } = useQuery({
    queryKey: categoriesKeys.permissions,
    queryFn: async () => {
      const response = await getCategoryPermissions()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  function invalidateCategories() {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: categoriesKeys.all }),
      queryClient.invalidateQueries({ queryKey: ["transactions"] }),
    ])
  }

  function handleSearchChange(value: string) {
    if (isSearchControlled) return
    setSearchInput(value)
  }

  const createCategoryMutation = useMutation({
    mutationFn: async (input: CreateCategoryInput) => {
      const response = await createCategory(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    // Not awaited: the dialog closes now and the loaded pages catch up, and
    // the page highlights the row once it arrives.
    onSuccess: () => {
      void invalidateCategories()
    },
  })

  const updateCategoryMutation = useMutation({
    mutationFn: async (input: UpdateCategoryInput) => {
      const response = await updateCategory(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    // Not awaited: the dialog closes now and the loaded pages catch up, and
    // the page highlights the row once it arrives.
    onSuccess: () => {
      void invalidateCategories()
    },
  })

  const deleteCategoryMutation = useMutation({
    mutationFn: async (categoryId: string) => {
      const response = await deleteCategory({ id: categoryId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    // Not awaited: the caller starts the row's collapse once the mutation
    // resolves, before the refetch drops the row.
    onSuccess: () => {
      void invalidateCategories()
    },
  })

  // One call per category, like the other lists: the batch stays small and
  // a refused one stops the rest with its own message.
  const deleteCategoriesMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      for (const categoryId of ids) {
        const response = await deleteCategory({ id: categoryId })

        if ("error" in response) {
          throw new Error(response.error)
        }
      }
    },
    onSettled: () => {
      void invalidateCategories()
    },
  })

  const setDefaultCategoryMutation = useMutation({
    mutationFn: async (categoryId: string) => {
      const response = await setDefaultCategory({ id: categoryId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateCategories,
  })

  return {
    categories,
    total: total ?? 0,
    categoriesQuery,
    isLoadingCategories: categoriesQuery.isLoading,
    /** The rows belong to the previous search while the new one loads. */
    isPlaceholderCategories: categoriesQuery.isPlaceholderData,
    isFetchingCategories:
      categoriesQuery.isFetching && !categoriesQuery.isFetchingNextPage,
    // A failed next page has its own retry in the list footer.
    errorCategories: categoriesQuery.isFetchNextPageError
      ? null
      : categoriesQuery.error,
    refetchCategories: categoriesQuery.refetch,

    permissions,
    isLoadingPermissions,

    createCategoryMutation,
    updateCategoryMutation,
    deleteCategoryMutation,
    deleteCategoriesMutation,
    setDefaultCategoryMutation,

    handleSearchChange,

    limit,
    search,
    searchInput,
    hasCategories: (total ?? 0) > 0,
  }
}

"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { createCategory } from "@/server/categories/create-category"
import { deleteCategory } from "@/server/categories/delete-category"
import { getCategoryPermissions } from "@/server/categories/get-category-permissions"
import { getCategories } from "@/server/categories/get-categories"
import { setDefaultCategory } from "@/server/categories/set-default-category"
import { updateCategory } from "@/server/categories/update-category"
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@/server/categories/category-schema"

const DEFAULT_LIMIT = 10
const SEARCH_DEBOUNCE_MS = 300

export const categoriesKeys = {
  all: ["categories"] as const,
  lists: () => ["categories", "list"] as const,
  list: (params: { search: string; page: number; limit: number }) =>
    ["categories", "list", params] as const,
  permissions: ["categories", "permissions"] as const,
}

export type UseCategoriesOptions = {
  search?: string
  page?: number
  limit?: number
}

function parsePage(value: string | null): number {
  const page = Number(value)
  if (!Number.isInteger(page) || page < 1) return 1
  return page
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
  const isPageControlled = options.page !== undefined

  const limit = options.limit ?? DEFAULT_LIMIT
  const search =
    options.search !== undefined
      ? options.search
      : parseSearch(searchParams.get("q"))
  const page =
    options.page !== undefined
      ? options.page
      : parsePage(searchParams.get("page"))

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  function replaceListParams(next: { q?: string; page?: number }) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextPage = next.page !== undefined ? next.page : page

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    if (nextPage > 1) params.set("page", String(nextPage))
    else params.delete("page")

    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  useEffect(() => {
    if (isSearchControlled || searchInput === search) return

    if (searchInput === "") {
      replaceListParams({ q: "", page: 1 })
      return
    }

    const timeoutId = window.setTimeout(() => {
      replaceListParams({ q: searchInput.trim(), page: 1 })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
    // Only react to searchInput. When `search` changes from the URL, render
    // sync updates searchInput; including `search` here would push the stale
    // input back into the URL on back/forward navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce only on searchInput
  }, [searchInput, isSearchControlled])

  const {
    data: categories,
    isLoading: isLoadingCategories,
    isFetching: isFetchingCategories,
    error: errorCategories,
    refetch: refetchCategories,
  } = useQuery({
    queryKey: categoriesKeys.list({ search, page, limit }),
    queryFn: async () => {
      const response = await getCategories({ search, page, limit })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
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

  function handlePageChange(nextPage: number) {
    if (isPageControlled) return
    replaceListParams({ page: nextPage })
  }

  const createCategoryMutation = useMutation({
    mutationFn: async (input: CreateCategoryInput) => {
      const response = await createCategory(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateCategories,
  })

  const updateCategoryMutation = useMutation({
    mutationFn: async (input: UpdateCategoryInput) => {
      const response = await updateCategory(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateCategories,
  })

  const deleteCategoryMutation = useMutation({
    mutationFn: async (categoryId: string) => {
      const response = await deleteCategory({ id: categoryId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateCategories,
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
    onSettled: invalidateCategories,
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

  const total = categories?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const hasCategories = total > 0
  const isPageOutOfRange =
    !isPageControlled && categories != null && page > totalPages

  useEffect(() => {
    if (isPageControlled || isLoadingCategories || !isPageOutOfRange) return
    replaceListParams({ page: totalPages })
    // replaceListParams is derived from the current URL; omit to avoid loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clamp only when page/totalPages change
  }, [isLoadingCategories, isPageControlled, isPageOutOfRange, totalPages])

  return {
    categories,
    isLoadingCategories: isLoadingCategories || isPageOutOfRange,
    isFetchingCategories: isFetchingCategories || isPageOutOfRange,
    errorCategories,
    refetchCategories,

    permissions,
    isLoadingPermissions,

    createCategoryMutation,
    updateCategoryMutation,
    deleteCategoryMutation,
    deleteCategoriesMutation,
    setDefaultCategoryMutation,

    handlePageChange,
    handleSearchChange,

    page,
    limit,
    search,
    searchInput,
    hasCategories,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  }
}

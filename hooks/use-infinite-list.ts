"use client"

import { useMemo } from "react"
import {
  keepPreviousData,
  useInfiniteQuery,
  type QueryKey,
} from "@tanstack/react-query"

import { flattenListPages } from "@/lib/list-page"

type InfiniteListOptions<Page extends { total?: number | null }, Row> = {
  queryKey: QueryKey
  /**
   * One page of the list, as the server action answers it: the page itself
   * or `{ error }`. A server that answers `{ data } | { error }` maps it:
   * `async (page) => { const r = await action(page); return "error" in r ? r : r.data }`.
   */
  fetchPage: (page: number) => Promise<Page | { error: string }>
  /** `nextListPage` or `nextPageFromTotal`, whichever the page shape fits. */
  getNextPageParam: (lastPage: Page) => number | undefined
  /** Module-level, so the flattened rows stay memoized across renders. */
  select: (page: Page) => readonly Row[]
  /** Module-level, for the same reason. */
  getId: (row: Row) => string
  enabled?: boolean
}

/**
 * A list that loads twenty rows at a time as the user scrolls. The rows of
 * every loaded page come back as one array; `first` is the first page, the
 * one that carries the total and any summary.
 */
export function useInfiniteList<Page extends { total?: number | null }, Row>({
  queryKey,
  fetchPage,
  getNextPageParam,
  select,
  getId,
  enabled,
}: InfiniteListOptions<Page, Row>) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: async ({ pageParam }) => {
      const response = await fetchPage(pageParam)

      if (typeof response === "object" && response && "error" in response) {
        throw new Error(String(response.error))
      }

      return response as Page
    },
    initialPageParam: 1,
    getNextPageParam,
    // The previous filter's rows hold the screen until the new ones land.
    placeholderData: keepPreviousData,
    enabled,
  })

  const rows = useMemo(
    () =>
      query.data
        ? flattenListPages(query.data.pages, select, getId)
        : undefined,
    [query.data, select, getId]
  )

  const first = query.data?.pages[0]

  return { query, rows, first, total: first?.total ?? null }
}

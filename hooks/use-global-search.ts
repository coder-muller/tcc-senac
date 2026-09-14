"use client"

import { useEffect, useState } from "react"
import { useInfiniteQuery, useQuery } from "@tanstack/react-query"

import { searchEverything, searchGroup } from "@/server/search/search"
import {
  MIN_SEARCH_LENGTH,
  SEARCH_PAGE_SIZE,
  type SearchGroupKey,
} from "@/server/search/search-schema"

const SEARCH_DEBOUNCE_MS = 300

export const searchKeys = {
  all: ["search"] as const,
  everything: (term: string) => ["search", "everything", term] as const,
  group: (term: string, group: SearchGroupKey) =>
    ["search", "group", group, term] as const,
}

/** The palette asks on every keystroke, so the term it queries with lags the
 *  one it shows — same 300ms the list pages already use. */
export function useDebouncedTerm(value: string) {
  const trimmed = value.trim()
  const [term, setTerm] = useState(trimmed)

  useEffect(() => {
    const timer = setTimeout(() => setTerm(trimmed), SEARCH_DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [trimmed])

  return term.length >= MIN_SEARCH_LENGTH ? term : ""
}

export function useSearchEverything(term: string, enabled: boolean) {
  return useQuery({
    queryKey: searchKeys.everything(term),
    enabled: enabled && term.length >= MIN_SEARCH_LENGTH,
    staleTime: 30_000,
    queryFn: async () => {
      const response = await searchEverything({ term })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
  })
}

export function useSearchGroup(term: string, group: SearchGroupKey | null) {
  return useInfiniteQuery({
    queryKey: searchKeys.group(term, group ?? "customers"),
    enabled: group !== null && term.length >= MIN_SEARCH_LENGTH,
    staleTime: 30_000,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const response = await searchGroup({
        term,
        group: group ?? "customers",
        page: pageParam,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
    getNextPageParam: (lastPage, pages) => {
      const loaded =
        (pages.length - 1) * SEARCH_PAGE_SIZE + lastPage.items.length

      return loaded < lastPage.total ? pages.length + 1 : undefined
    },
  })
}

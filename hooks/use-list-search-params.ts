"use client"

import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"

const SEARCH_DEBOUNCE_MS = 300

type ListSearchParamsConfig<Filter extends string, Sort extends string> = {
  filters: readonly Filter[]
  defaultFilter: Filter
  sorts: readonly Sort[]
  defaultSort: Sort
}

function parseOption<Option extends string>(
  value: string | null,
  options: readonly Option[],
  fallback: Option
): Option {
  return options.find((option) => option === value) ?? fallback
}

/**
 * Search, filter and sort of a list, kept in the URL so the state
 * survives a reload and back/forward. Mirrors the customers list: the History
 * API skips the RSC round trip, every change rewrites the current entry, and
 * the search input debounces before it lands. Lists scroll infinitely, so
 * there is no page in the URL; an old `?page=` link is cleaned on the next
 * change.
 */
export function useListSearchParams<
  Filter extends string,
  Sort extends string,
>({
  filters,
  defaultFilter,
  sorts,
  defaultSort,
}: ListSearchParamsConfig<Filter, Sort>) {
  const searchParams = useSearchParams()

  const search = searchParams.get("q")?.trim() ?? ""
  const filter = parseOption(searchParams.get("status"), filters, defaultFilter)
  const sort = parseOption(searchParams.get("sort"), sorts, defaultSort)

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  function replaceParams(next: { q?: string; status?: Filter; sort?: Sort }) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextFilter = next.status !== undefined ? next.status : filter
    const nextSort = next.sort !== undefined ? next.sort : sort

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    if (nextFilter !== defaultFilter) params.set("status", nextFilter)
    else params.delete("status")

    if (nextSort !== defaultSort) params.set("sort", nextSort)
    else params.delete("sort")

    // Old paged links: the list no longer reads it.
    params.delete("page")

    const url = new URL(window.location.href)
    url.search = params.toString()
    window.history.replaceState(null, "", url)
  }

  const replaceParamsRef = useRef(replaceParams)

  useEffect(() => {
    replaceParamsRef.current = replaceParams
  })

  useEffect(() => {
    if (searchInput === search) return

    if (searchInput === "") {
      replaceParams({ q: "" })
      return
    }

    const timeoutId = window.setTimeout(() => {
      // Through the ref: a filter or sort picked while the timer ran must
      // not be undone by the snapshot this effect closed over.
      replaceParamsRef.current({ q: searchInput.trim() })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
    // Only react to searchInput: when `search` changes from the URL, render
    // sync updates searchInput, and reacting to it here would push the stale
    // input back into the URL on back/forward navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce only on searchInput
  }, [searchInput])

  return {
    search,
    searchInput,
    setSearchInput,
    filter,
    sort,
    /** @deprecated */
    // TODO(infinite-scroll): remove once callers migrate
    page: 1,
    isFiltering: search !== "" || filter !== defaultFilter,
    setFilter: (value: Filter) => replaceParams({ status: value }),
    setSort: (value: Sort) => replaceParams({ sort: value }),
    /** @deprecated No-op: lists scroll infinitely. */
    // TODO(infinite-scroll): remove once callers migrate
    setPage: (value: number) => void value,
    /** @deprecated No-op: lists scroll infinitely. */
    // TODO(infinite-scroll): remove once callers migrate
    clampPage: (value: number) => void value,
    clearFilters: () => replaceParams({ q: "", status: defaultFilter }),
  }
}

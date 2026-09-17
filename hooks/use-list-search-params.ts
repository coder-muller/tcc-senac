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

function parsePage(value: string | null): number {
  const page = Number(value)
  if (!Number.isInteger(page) || page < 1) return 1
  return page
}

function parseOption<Option extends string>(
  value: string | null,
  options: readonly Option[],
  fallback: Option
): Option {
  return options.find((option) => option === value) ?? fallback
}

/**
 * Search, filter, sort and page of a list, kept in the URL so the state
 * survives a reload and back/forward. Mirrors the customers list: the History
 * API skips the RSC round trip, paging earns a history entry, everything else
 * rewrites the current one, and the search input debounces before it lands.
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
  const page = parsePage(searchParams.get("page"))

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  function replaceParams(
    next: { q?: string; status?: Filter; sort?: Sort; page?: number },
    { push = Object.keys(next).every((key) => key === "page") } = {}
  ) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextFilter = next.status !== undefined ? next.status : filter
    const nextSort = next.sort !== undefined ? next.sort : sort
    const nextPage = next.page !== undefined ? next.page : page

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    if (nextFilter !== defaultFilter) params.set("status", nextFilter)
    else params.delete("status")

    if (nextSort !== defaultSort) params.set("sort", nextSort)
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

  const replaceParamsRef = useRef(replaceParams)

  useEffect(() => {
    replaceParamsRef.current = replaceParams
  })

  useEffect(() => {
    if (searchInput === search) return

    if (searchInput === "") {
      replaceParams({ q: "", page: 1 })
      return
    }

    const timeoutId = window.setTimeout(() => {
      // Through the ref: a filter or sort picked while the timer ran must
      // not be undone by the snapshot this effect closed over.
      replaceParamsRef.current({ q: searchInput.trim(), page: 1 })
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
    page,
    isFiltering: search !== "" || filter !== defaultFilter,
    setFilter: (value: Filter) => replaceParams({ status: value, page: 1 }),
    setSort: (value: Sort) => replaceParams({ sort: value, page: 1 }),
    setPage: (value: number) => replaceParams({ page: value }),
    /** Pulls an out-of-range page back without a history entry: pushing one
     *  would make Back land on the same bad page and clamp it again. */
    clampPage: (value: number) =>
      replaceParams({ page: value }, { push: false }),
    clearFilters: () =>
      replaceParams({ q: "", status: defaultFilter, page: 1 }),
  }
}

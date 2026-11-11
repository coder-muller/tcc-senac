"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"

import { useInfiniteList } from "@/hooks/use-infinite-list"
import { LIST_PAGE_SIZE, nextPageFromTotal } from "@/lib/list-page"
import {
  auditLevelFilters,
  type AuditLevelFilter,
  type AuditLogListItem,
  type AuditLogsPage,
} from "@/server/audit/audit-schema"
import { getAuditLog } from "@/server/audit/get-audit-log"
import { getAuditLogs } from "@/server/audit/get-audit-logs"
import { getAuditPermissions } from "@/server/audit/get-audit-permissions"

const SEARCH_DEBOUNCE_MS = 300

export const auditLogsKeys = {
  all: ["audit-logs"] as const,
  lists: () => ["audit-logs", "list"] as const,
  list: (params: { search: string; level: AuditLevelFilter }) =>
    ["audit-logs", "list", params] as const,
  details: () => ["audit-logs", "detail"] as const,
  detail: (id: string) => ["audit-logs", "detail", id] as const,
  permissions: ["audit-logs", "permissions"] as const,
}

export type UseAuditLogsOptions = {
  search?: string
  level?: AuditLevelFilter
}

function selectLogs(page: AuditLogsPage) {
  return page.data
}

function getLogId(log: AuditLogListItem) {
  return log.id
}

function parseSearch(value: string | null): string {
  return value?.trim() ?? ""
}

function parseLevel(value: string | null): AuditLevelFilter {
  const level = auditLevelFilters.find((filter) => filter === value)
  return level ?? "all"
}

export function useAuditLogs(options: UseAuditLogsOptions = {}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const isSearchControlled = options.search !== undefined
  const isLevelControlled = options.level !== undefined

  const search =
    options.search !== undefined
      ? options.search
      : parseSearch(searchParams.get("q"))
  const level =
    options.level !== undefined
      ? options.level
      : parseLevel(searchParams.get("level"))

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  function replaceListParams(next: { q?: string; level?: AuditLevelFilter }) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextLevel = next.level !== undefined ? next.level : level

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    if (nextLevel !== "all") params.set("level", nextLevel)
    else params.delete("level")

    // Old paged links: the list no longer reads it.
    params.delete("page")

    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  const replaceListParamsRef = useRef(replaceListParams)

  useEffect(() => {
    replaceListParamsRef.current = replaceListParams
  })

  useEffect(() => {
    if (isSearchControlled || searchInput === search) return

    if (searchInput === "") {
      replaceListParams({ q: "" })
      return
    }

    const timeoutId = window.setTimeout(() => {
      // Through the ref: a level picked while the timer ran must not be
      // undone by the snapshot this effect closed over.
      replaceListParamsRef.current({ q: searchInput.trim() })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce only on searchInput
  }, [searchInput, isSearchControlled])

  const { data: permissions, isLoading: isLoadingPermissions } = useQuery({
    queryKey: auditLogsKeys.permissions,
    queryFn: async () => {
      const response = await getAuditPermissions()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  const canRead = permissions?.canRead ?? false

  const {
    query: logsQuery,
    rows: logs,
    total,
  } = useInfiniteList({
    queryKey: auditLogsKeys.list({ search, level }),
    enabled: canRead,
    fetchPage: (page) =>
      getAuditLogs({ search, level, page, limit: LIST_PAGE_SIZE }),
    getNextPageParam: nextPageFromTotal,
    select: selectLogs,
    getId: getLogId,
  })

  const {
    data: selectedLog,
    isLoading: isLoadingSelectedLog,
    error: errorSelectedLog,
  } = useQuery({
    queryKey: auditLogsKeys.detail(selectedLogId ?? ""),
    enabled: canRead && Boolean(selectedLogId),
    queryFn: async () => {
      if (!selectedLogId) {
        throw new Error("Registro inválido")
      }

      const response = await getAuditLog({ id: selectedLogId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  function handleSearchChange(value: string) {
    if (isSearchControlled) return
    setSearchInput(value)
  }

  function handleLevelChange(value: AuditLevelFilter) {
    if (isLevelControlled) return
    replaceListParams({ level: value })
  }

  function clearListFilters() {
    if (isSearchControlled && isLevelControlled) return
    replaceListParams({ q: "", level: "all" })
  }

  return {
    logs,
    logsQuery,
    total: total ?? 0,
    isLoadingLogs: logsQuery.isLoading,
    isFetchingLogs: logsQuery.isFetching && !logsQuery.isFetchingNextPage,
    // A failed next page has its own retry in the list footer.
    errorLogs: logsQuery.isFetchNextPageError ? null : logsQuery.error,
    refetchLogs: logsQuery.refetch,

    permissions,
    isLoadingPermissions,
    canRead,

    selectedLogId,
    setSelectedLogId,
    selectedLog,
    isLoadingSelectedLog,
    errorSelectedLog,

    handleSearchChange,
    handleLevelChange,
    clearListFilters,

    search,
    searchInput,
    level,
    hasLogs: (total ?? 0) > 0,
  }
}

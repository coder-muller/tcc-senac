"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"

import { getAuditLog } from "@/server/audit/get-audit-log"
import { getAuditLogs } from "@/server/audit/get-audit-logs"
import { getAuditPermissions } from "@/server/audit/get-audit-permissions"

const DEFAULT_LIMIT = 10
const SEARCH_DEBOUNCE_MS = 300

export const auditLogsKeys = {
  all: ["audit-logs"] as const,
  lists: () => ["audit-logs", "list"] as const,
  list: (params: { search: string; page: number; limit: number }) =>
    ["audit-logs", "list", params] as const,
  details: () => ["audit-logs", "detail"] as const,
  detail: (id: string) => ["audit-logs", "detail", id] as const,
  permissions: ["audit-logs", "permissions"] as const,
}

export type UseAuditLogsOptions = {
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

export function useAuditLogs(options: UseAuditLogsOptions = {}) {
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
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null)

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
    data: logs,
    isLoading: isLoadingLogs,
    isFetching: isFetchingLogs,
    error: errorLogs,
    refetch: refetchLogs,
  } = useQuery({
    queryKey: auditLogsKeys.list({ search, page, limit }),
    enabled: canRead,
    queryFn: async () => {
      const response = await getAuditLogs({ search, page, limit })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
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

  function handlePageChange(nextPage: number) {
    if (isPageControlled) return
    replaceListParams({ page: nextPage })
  }

  const total = logs?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const hasLogs = total > 0
  const isPageOutOfRange =
    !isPageControlled && logs != null && page > totalPages

  useEffect(() => {
    if (isPageControlled || isLoadingLogs || !isPageOutOfRange) return
    replaceListParams({ page: totalPages })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clamp only when page/totalPages change
  }, [isLoadingLogs, isPageControlled, isPageOutOfRange, totalPages])

  return {
    logs,
    isLoadingLogs: isLoadingLogs || isPageOutOfRange,
    isFetchingLogs: isFetchingLogs || isPageOutOfRange,
    errorLogs,
    refetchLogs,

    permissions,
    isLoadingPermissions,
    canRead,

    selectedLogId,
    setSelectedLogId,
    selectedLog,
    isLoadingSelectedLog,
    errorSelectedLog,

    handlePageChange,
    handleSearchChange,

    page,
    limit,
    search,
    searchInput,
    hasLogs,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  }
}

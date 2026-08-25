"use client"

import type { CSSProperties } from "react"
import { useRef } from "react"
import { LockIcon, SearchIcon } from "lucide-react"

import { useAuditLogs } from "@/hooks/use-audit-logs"
import { useHotkey } from "@/hooks/use-hotkey"
import { cn } from "@/lib/utils"
import { CustomersPagination } from "@/components/protected/customers/customers-pagination"
import { ListEmptyState } from "@/components/protected/settings/shared/list-empty-state"
import { SettingsPageHeader } from "@/components/protected/settings/settings-page-header"
import { Card, CardContent } from "@/components/ui/card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"

import { AuditLogSheet } from "./audit-log-sheet"
import { AuditLogsTable } from "./audit-logs-table"
import { AuditLogsEmptyState } from "./empty-state"
import { AuditLogsErrorState } from "./error-state"
import { AuditLogsLoadingState } from "./loading-state"
import { AuditLogsNoResultState } from "./no-result-state"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

export function AuditSettings() {
  const searchInputRef = useRef<HTMLInputElement>(null)

  const {
    logs,
    isLoadingLogs,
    isFetchingLogs,
    errorLogs,
    refetchLogs,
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
    hasNextPage,
    hasPreviousPage,
  } = useAuditLogs()

  useHotkey({
    key: "/",
    handler: () => {
      const input = searchInputRef.current

      if (!input) {
        return
      }

      input.focus()
      input.select()
    },
    enabled: canRead,
  })

  const header = (
    <SettingsPageHeader
      title="Auditoria"
      description="Histórico das alterações feitas nesta organização."
    />
  )

  if (isLoadingPermissions) {
    return (
      <div className="flex w-full flex-col gap-4">
        {header}
        <AuditLogsLoadingState />
      </div>
    )
  }

  if (!canRead) {
    return (
      <div className="flex w-full flex-col gap-4">
        {header}
        <div className="list-enter" style={enterStyle(2)}>
          <Card size="sm">
            <CardContent>
              <ListEmptyState
                icon={LockIcon}
                title="Acesso restrito"
                description="Somente administradores podem ver a auditoria desta organização."
              />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const content = (() => {
    if (isLoadingLogs) {
      return <AuditLogsLoadingState />
    }

    if (errorLogs) {
      return <AuditLogsErrorState onRetry={() => refetchLogs()} />
    }

    if (!hasLogs && search) {
      return (
        <AuditLogsNoResultState
          search={search}
          onClearSearch={() => handleSearchChange("")}
        />
      )
    }

    if (!hasLogs) {
      return <AuditLogsEmptyState />
    }

    return (
      <div
        className={cn(
          "overflow-hidden rounded-lg border",
          isFetchingLogs && "animate-pulse"
        )}
      >
        <AuditLogsTable
          logs={logs?.data ?? []}
          onSelect={(log) => setSelectedLogId(log.id)}
        />

        <CustomersPagination
          page={page}
          limit={limit}
          total={logs?.total || 0}
          onPageChange={handlePageChange}
          hasPreviousPage={hasPreviousPage}
          hasNextPage={hasNextPage}
          itemLabel="registros"
        />
      </div>
    )
  })()

  return (
    <>
      <div className="flex w-full flex-col gap-4">
        {header}

        <div
          className="flex list-enter items-center justify-between gap-2"
          style={enterStyle(2)}
        >
          <InputGroup className="w-full max-w-sm">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              ref={searchInputRef}
              placeholder="Buscar registros"
              value={searchInput}
              onChange={(event) => handleSearchChange(event.target.value)}
              aria-label="Buscar registros"
              aria-keyshortcuts="/"
            />
            <InputGroupAddon align="inline-end" className="hidden md:flex">
              <ShortcutKbd keys={["/"]} grouped={false} />
            </InputGroupAddon>
          </InputGroup>
        </div>

        <div className="list-enter" style={enterStyle(3)}>
          {content}
        </div>
      </div>

      <AuditLogSheet
        open={selectedLogId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedLogId(null)
          }
        }}
        log={selectedLog}
        isLoading={isLoadingSelectedLog}
        error={errorSelectedLog instanceof Error ? errorSelectedLog : null}
      />
    </>
  )
}

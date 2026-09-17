"use client"

import type { CSSProperties } from "react"
import { useEffect } from "react"
import { LockIcon, ScrollTextIcon, SearchIcon } from "lucide-react"
import { toast } from "sonner"

import { useAuditLogs } from "@/hooks/use-audit-logs"
import { ListCard } from "@/components/protected/list/list-card"
import { ListPagination } from "@/components/protected/list/list-pagination"
import { ListToolbar } from "@/components/protected/list/list-toolbar"
import { ListEmptyState } from "@/components/protected/settings/shared/list-empty-state"
import { SettingsPageHeader } from "@/components/protected/settings/settings-page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

import { AuditLogSheet } from "./audit-log-sheet"
import { AuditLogsTable } from "./audit-logs-table"
import { AuditLogsErrorState } from "./error-state"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function AuditSettings() {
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
    hasNextPage,
    hasPreviousPage,
  } = useAuditLogs()

  const header = (
    <SettingsPageHeader
      title="Auditoria"
      description="Histórico das alterações feitas nesta organização."
    />
  )

  useEffect(() => {
    if (!errorLogs || !logs) return

    toast.error("Não foi possível atualizar a lista", {
      id: "audit-refetch-error",
      description: getErrorMessage(errorLogs, ""),
      action: {
        label: "Tentar de novo",
        onClick: () => void refetchLogs(),
      },
    })
  }, [errorLogs, logs, refetchLogs])

  if (isLoadingPermissions) {
    return (
      <div className="flex w-full flex-col gap-4">
        {header}
        <div className="list-enter" style={enterStyle(2)}>
          <ListCard>
            <AuditLogsTable
              logs={undefined}
              isLoading
              isFetching={false}
              selectedLogId={null}
              emptyState={null}
            />
          </ListCard>
        </div>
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

  const isFiltering = search !== ""

  const emptyState = (
    <Empty className="border-0 py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {isFiltering ? <SearchIcon /> : <ScrollTextIcon />}
        </EmptyMedia>
        <EmptyTitle className="text-base">
          {isFiltering ? "Nenhum registro encontrado" : "Nenhum registro ainda"}
        </EmptyTitle>
        <EmptyDescription>
          {isFiltering
            ? "Nenhum registro corresponde à busca."
            : "As ações feitas nesta organização aparecem aqui."}
        </EmptyDescription>
      </EmptyHeader>
      {isFiltering ? (
        <EmptyContent>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSearchChange("")}
          >
            Limpar busca
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  )

  return (
    <>
      <div className="flex w-full flex-col gap-4">
        {header}

        <p role="status" className="sr-only">
          {isFetchingLogs && logs ? "Atualizando registros…" : ""}
        </p>

        <div className="flex flex-col gap-4">
          <div className="list-enter" style={enterStyle(2)}>
            <ListToolbar
              search={searchInput}
              onSearchChange={handleSearchChange}
              placeholder="Buscar registros"
              searchLabel="Buscar registros por pessoa, ação ou alvo"
              selectedCount={0}
              selectionLabel=""
              onDeleteSelected={() => {}}
              onClearSelection={() => {}}
              hotkeysEnabled={!selectedLogId}
            />
          </div>

          <div className="list-enter" style={enterStyle(3)}>
            {errorLogs && !logs ? (
              <AuditLogsErrorState onRetry={() => void refetchLogs()} />
            ) : (
              <ListCard>
                <AuditLogsTable
                  logs={logs?.data}
                  isLoading={isLoadingLogs}
                  isFetching={isFetchingLogs}
                  selectedLogId={selectedLogId}
                  onRowClick={(log) => setSelectedLogId(log.id)}
                  emptyState={emptyState}
                />

                {logs ? (
                  <ListPagination
                    page={page}
                    limit={limit}
                    total={logs.total}
                    onPageChange={handlePageChange}
                    hasPreviousPage={hasPreviousPage}
                    hasNextPage={hasNextPage}
                    itemLabel="registros"
                  />
                ) : null}
              </ListCard>
            )}
          </div>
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

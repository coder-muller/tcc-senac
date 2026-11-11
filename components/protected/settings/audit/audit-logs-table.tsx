"use client"

import * as React from "react"

import type { AuditLogListItem } from "@/server/audit/audit-schema"
import { ListTable } from "@/components/protected/list/list-table"

import {
  AuditSkeletonRows,
  auditColumnClassName,
  buildAuditColumns,
} from "./audit-columns"

export type AuditLogsTableProps = {
  logs: AuditLogListItem[] | undefined
  isLoading: boolean
  isFetching: boolean
  selectedLogId: string | null
  onRowClick?: (log: AuditLogListItem) => void
  emptyState: React.ReactNode
  footer?: React.ReactNode
}

export function AuditLogsTable({
  logs,
  isLoading,
  isFetching,
  selectedLogId,
  onRowClick,
  emptyState,
  footer,
}: AuditLogsTableProps) {
  const columns = React.useMemo(
    () =>
      buildAuditColumns({
        onOpen: onRowClick ?? (() => {}),
      }),
    [onRowClick]
  )

  return (
    <ListTable
      columns={columns}
      data={logs}
      getRowId={(log) => log.id}
      isLoading={isLoading}
      isFetching={isFetching}
      rowSelection={{}}
      onRowSelectionChange={() => {}}
      enableRowSelection={false}
      columnClassName={auditColumnClassName}
      skeletonRows={<AuditSkeletonRows />}
      emptyState={emptyState}
      footer={footer}
      onRowClick={onRowClick}
      rowClassName={(log) =>
        log.id === selectedLogId ? "bg-muted/50" : undefined
      }
    />
  )
}

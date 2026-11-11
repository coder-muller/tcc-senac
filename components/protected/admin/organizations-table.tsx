"use client"

import * as React from "react"
import type { RowSelectionState } from "@tanstack/react-table"

import type { AdminOrganizationListItem } from "@/server/admin/admin-schema"

import {
  OrganizationsSkeletonRows,
  buildOrganizationsColumns,
  organizationsColumnClassName,
} from "./organizations-columns"
import { ListTable } from "@/components/protected/list/list-table"
import type { RowMotion } from "@/components/protected/list/use-row-motion"

export type AdminOrganizationsTableProps = {
  organizations: AdminOrganizationListItem[] | undefined
  isLoading: boolean
  isFetching: boolean
  onDelete: (organizationId: string, onSuccess: () => void) => void
  deletingOrganizationId: string | null
  rowSelection: RowSelectionState
  onRowSelectionChange: React.Dispatch<React.SetStateAction<RowSelectionState>>
  emptyState: React.ReactNode
  rowMotion: { motionOf: (id: string) => RowMotion | undefined }
  footer?: React.ReactNode
}

export function AdminOrganizationsTable({
  organizations,
  isLoading,
  isFetching,
  onDelete,
  deletingOrganizationId,
  rowSelection,
  onRowSelectionChange,
  emptyState,
  rowMotion,
  footer,
}: AdminOrganizationsTableProps) {
  const columns = React.useMemo(
    () =>
      buildOrganizationsColumns({
        onDelete,
        deletingOrganizationId,
      }),
    [deletingOrganizationId, onDelete]
  )

  return (
    <ListTable
      columns={columns}
      data={organizations}
      getRowId={(organization) => organization.id}
      isLoading={isLoading}
      isFetching={isFetching}
      rowSelection={rowSelection}
      onRowSelectionChange={onRowSelectionChange}
      enableRowSelection
      columnClassName={organizationsColumnClassName}
      skeletonRows={<OrganizationsSkeletonRows />}
      emptyState={emptyState}
      rowMotion={rowMotion}
      footer={footer}
    />
  )
}

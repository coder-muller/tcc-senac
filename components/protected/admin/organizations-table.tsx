"use client"

import * as React from "react"

import type { AdminOrganizationListItem } from "@/server/admin/admin-schema"

import {
  OrganizationsSkeletonRows,
  buildOrganizationsColumns,
  organizationsColumnClassName,
} from "./organizations-columns"
import { ListTable } from "@/components/protected/list/list-table"

export type AdminOrganizationsTableProps = {
  organizations: AdminOrganizationListItem[] | undefined
  isLoading: boolean
  isFetching: boolean
  onDelete: (organizationId: string, onSuccess: () => void) => void
  deletingOrganizationId: string | null
  emptyState: React.ReactNode
}

export function AdminOrganizationsTable({
  organizations,
  isLoading,
  isFetching,
  onDelete,
  deletingOrganizationId,
  emptyState,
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
      rowSelection={{}}
      onRowSelectionChange={() => {}}
      enableRowSelection={false}
      columnClassName={organizationsColumnClassName}
      skeletonRows={<OrganizationsSkeletonRows />}
      emptyState={emptyState}
    />
  )
}

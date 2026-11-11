"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import type { RowSelectionState } from "@tanstack/react-table"

import type { CustomerListItem } from "@/server/customers/customer-schema"

import { buildCustomersColumns } from "./customers-columns"
import {
  CustomersSkeletonRows,
  customersColumnClassName,
} from "./customers-skeleton"
import { ListTable } from "@/components/protected/list/list-table"
import type { RowMotion } from "@/components/protected/list/use-row-motion"

export type CustomersTableProps = {
  customers: CustomerListItem[] | undefined
  isLoading: boolean
  isFetching: boolean
  canUpdate: boolean
  canDelete: boolean
  busyCustomerIds: ReadonlySet<string>
  rowSelection: RowSelectionState
  onRowSelectionChange: React.Dispatch<React.SetStateAction<RowSelectionState>>
  onEdit: (customer: CustomerListItem) => void
  onDelete: (customers: CustomerListItem[]) => void
  emptyState: React.ReactNode
  rowMotion: { motionOf: (id: string) => RowMotion | undefined }
  rowClassName?: (customer: CustomerListItem) => string | undefined
  footer?: React.ReactNode
}

export function CustomersTable({
  customers,
  isLoading,
  isFetching,
  canUpdate,
  canDelete,
  busyCustomerIds,
  rowSelection,
  onRowSelectionChange,
  onEdit,
  onDelete,
  emptyState,
  rowMotion,
  rowClassName,
  footer,
}: CustomersTableProps) {
  const router = useRouter()

  const columns = React.useMemo(
    () =>
      buildCustomersColumns({
        canUpdate,
        canDelete,
        busyCustomerIds,
        onEdit,
        onDelete,
      }),
    [busyCustomerIds, canDelete, canUpdate, onDelete, onEdit]
  )

  // The select column stays put for everyone, disabled where selecting is
  // off limits; only the actions column leaves when nobody can act on it.
  const showActions = canUpdate || canDelete

  return (
    <ListTable
      columns={columns}
      data={customers}
      getRowId={(customer) => customer.id}
      isLoading={isLoading}
      isFetching={isFetching}
      rowSelection={rowSelection}
      onRowSelectionChange={onRowSelectionChange}
      enableRowSelection={canDelete}
      columnClassName={customersColumnClassName}
      hiddenColumnIds={showActions ? [] : ["actions"]}
      skeletonRows={<CustomersSkeletonRows showActions={showActions} />}
      emptyState={emptyState}
      rowMotion={rowMotion}
      rowClassName={rowClassName}
      footer={footer}
      onRowClick={(customer) => router.push(`/customers/${customer.id}/agenda`)}
    />
  )
}

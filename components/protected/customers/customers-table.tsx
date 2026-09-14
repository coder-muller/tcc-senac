"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useTable, type RowSelectionState } from "@tanstack/react-table"

import { cn } from "@/lib/utils"
import type { CustomerListItem } from "@/server/customers/customer-schema"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { buildCustomersColumns } from "./customers-columns"
import {
  CustomersSkeletonRows,
  customersColumnClassName as columnClassName,
} from "./customers-skeleton"
import { customersTableFeatures } from "./customers-table-features"

const EMPTY_CUSTOMERS: CustomerListItem[] = []

// The row opens the customer; anything that acts on its own stays out of it.
function isRowInteractive(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(
      target.closest(
        "a, button, label, input, textarea, select, [role='checkbox'], [role='menuitem']"
      )
    )
  )
}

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

  const table = useTable({
    features: customersTableFeatures,
    columns,
    data: customers ?? EMPTY_CUSTOMERS,
    getRowId: (customer) => customer.id,
    enableRowSelection: canDelete,
    state: { rowSelection },
    onRowSelectionChange,
  })

  const rows = table.getRowModel().rows
  // The select column stays put for everyone, disabled where selecting is
  // off limits; only the actions column leaves when nobody can act on it.
  const showActions = canUpdate || canDelete
  const isHidden = (columnId: string) => columnId === "actions" && !showActions
  const visibleColumnCount = columns.length - (showActions ? 0 : 1)

  return (
    <Table aria-busy={isFetching || undefined}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {table.getHeaderGroups().map((headerGroup) =>
            headerGroup.headers.map((header) => (
              <TableHead
                key={header.id}
                className={cn(
                  "h-10 text-xs font-medium text-muted-foreground",
                  columnClassName[header.column.id],
                  isHidden(header.column.id) && "hidden"
                )}
              >
                {header.isPlaceholder ? null : (
                  <table.FlexRender header={header} />
                )}
              </TableHead>
            ))
          )}
        </TableRow>
      </TableHeader>

      {/* Only the rows fade and pulse while the next page loads; the
          header stays put so the layout holds. */}
      <TableBody
        className={cn(
          "transition-opacity duration-150",
          isFetching && !isLoading && "opacity-60 motion-safe:animate-pulse"
        )}
      >
        {isLoading ? (
          <CustomersSkeletonRows showActions={showActions} />
        ) : rows.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={visibleColumnCount} className="p-0">
              {emptyState}
            </TableCell>
          </TableRow>
        ) : (
          rows.map((row) => (
            <TableRow
              key={row.id}
              data-state={row.getIsSelected() ? "selected" : undefined}
              className="group/row cursor-pointer"
              onClick={(event) => {
                if (isRowInteractive(event.target)) return
                router.push(`/customers/${row.id}`)
              }}
            >
              {row.getAllCells().map((cell) => (
                <TableCell
                  key={cell.id}
                  className={cn(
                    "py-3",
                    columnClassName[cell.column.id],
                    isHidden(cell.column.id) && "hidden"
                  )}
                >
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}

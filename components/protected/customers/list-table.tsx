"use client"

import type { Dispatch, MouseEvent, ReactNode, SetStateAction } from "react"
import {
  useTable,
  type ColumnDef,
  type Row,
  type RowData,
  type RowSelectionState,
} from "@tanstack/react-table"

import { cn } from "@/lib/utils"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { listTableFeatures } from "./list-table-features"

// The row opens its item; anything that acts on its own stays out of it.
export function isRowInteractive(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(
      target.closest(
        "a, button, label, input, textarea, select, [role='checkbox'], [role='menuitem']"
      )
    )
  )
}

export type ListTableProps<TData extends RowData> = {
  // `any` matches what `columnHelper.columns` returns; `unknown` would not.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<typeof listTableFeatures, TData, any>[]
  data: TData[] | undefined
  getRowId: (row: TData) => string
  isLoading: boolean
  isFetching: boolean
  rowSelection: RowSelectionState
  onRowSelectionChange: Dispatch<SetStateAction<RowSelectionState>>
  enableRowSelection:
    boolean | ((row: Row<typeof listTableFeatures, TData>) => boolean)
  /** Width and visibility per column id, shared with the skeleton rows. */
  columnClassName: Record<string, string>
  /** Columns left out entirely, e.g. actions when nobody can act. */
  hiddenColumnIds?: string[]
  skeletonRows: ReactNode
  emptyState: ReactNode
  onRowClick?: (row: TData, event: MouseEvent<HTMLTableRowElement>) => void
  rowClassName?: (row: TData) => string | undefined
}

/**
 * The table every customer list is built on: a select column, a body that
 * pulses while the next page loads, and an empty state that spans the row.
 */
export function ListTable<TData extends RowData>({
  columns,
  data,
  getRowId,
  isLoading,
  isFetching,
  rowSelection,
  onRowSelectionChange,
  enableRowSelection,
  columnClassName,
  hiddenColumnIds = [],
  skeletonRows,
  emptyState,
  onRowClick,
  rowClassName,
}: ListTableProps<TData>) {
  const table = useTable({
    features: listTableFeatures,
    columns,
    data: data ?? [],
    getRowId,
    enableRowSelection,
    state: { rowSelection },
    onRowSelectionChange,
  })

  const rows = table.getRowModel().rows
  const isHidden = (columnId: string) => hiddenColumnIds.includes(columnId)
  const visibleColumnCount = columns.length - hiddenColumnIds.length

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
          skeletonRows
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
              className={cn(
                "group/row",
                onRowClick && "cursor-pointer",
                rowClassName?.(row.original)
              )}
              onClick={
                onRowClick
                  ? (event) => {
                      if (isRowInteractive(event.target)) return
                      onRowClick(row.original, event)
                    }
                  : undefined
              }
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

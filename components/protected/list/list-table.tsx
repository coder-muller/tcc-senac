"use client"

import {
  useEffect,
  useState,
  type Dispatch,
  type MouseEvent,
  type ReactNode,
  type SetStateAction,
} from "react"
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
import { ROW_MOTION_MS, type RowMotion } from "./use-row-motion"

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

type EmptyRowState = "static" | RowMotion | null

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
  /**
   * Row motion from `useRowMotion` (pass the hook's result). Rows collapse
   * on exit and expand on enter; leave it out for a table without motion.
   */
  rowMotion?: { motionOf: (id: string) => RowMotion | undefined }
  /** Rendered after the table, e.g. `<ListLoadMore />`. */
  footer?: ReactNode
}

/**
 * The table every list is built on: a select column, a body that
 * dims while the next page loads, and an empty state that spans the row.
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
  rowMotion,
  footer,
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

  const motions = rows.map((row) => rowMotion?.motionOf(row.id))
  const isEmptying =
    motions.length > 0 && motions.every((motion) => motion === "exit")
  const isFilling = motions.some((motion) => motion === "enter")
  const wantsEmpty = rows.length === 0 || isEmptying

  // The empty state mounts when the last row leaves and animates in; once a
  // row arrives it animates out and unmounts after the motion.
  const [emptyRow, setEmptyRow] = useState<EmptyRowState>(
    wantsEmpty ? "static" : null
  )
  let nextEmptyRow = emptyRow
  if (wantsEmpty) {
    if (emptyRow === null || emptyRow === "exit") {
      nextEmptyRow = isEmptying ? "enter" : "static"
    }
  } else if (emptyRow === "enter" || (emptyRow === "static" && isFilling)) {
    nextEmptyRow = "exit"
  } else if (emptyRow === "static") {
    nextEmptyRow = null
  }
  if (nextEmptyRow !== emptyRow) setEmptyRow(nextEmptyRow)

  useEffect(() => {
    if (emptyRow !== "exit") return
    const timer = window.setTimeout(() => setEmptyRow(null), ROW_MOTION_MS)
    return () => window.clearTimeout(timer)
  }, [emptyRow])

  const showEmptyRow = !isLoading && nextEmptyRow !== null

  return (
    <>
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

        {/* Only the rows dim while the next page loads; the header stays put
          so the layout holds. A static dim, not a pulse: animating hundreds
          of rows over and over is wasteful on long lists. */}
        <TableBody
          className={cn(
            "transition-opacity duration-150",
            isFetching && !isLoading && "opacity-60"
          )}
        >
          {isLoading ? (
            skeletonRows
          ) : (
            <>
              {rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-row-id={row.id}
                  data-state={row.getIsSelected() ? "selected" : undefined}
                  data-motion={rowMotion?.motionOf(row.id)}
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
                      {rowMotion ? (
                        <div className="row-collapse">
                          <div>
                            <table.FlexRender cell={cell} />
                          </div>
                        </div>
                      ) : (
                        <table.FlexRender cell={cell} />
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
              {showEmptyRow ? (
                <TableRow
                  key="empty"
                  data-empty-motion={
                    nextEmptyRow === "static" ? undefined : nextEmptyRow
                  }
                  className="hover:bg-transparent"
                >
                  <TableCell colSpan={visibleColumnCount} className="p-0">
                    {rowMotion ? (
                      <div className="row-collapse">
                        <div>{emptyState}</div>
                      </div>
                    ) : (
                      emptyState
                    )}
                  </TableCell>
                </TableRow>
              ) : null}
            </>
          )}
        </TableBody>
      </Table>
      {footer}
    </>
  )
}

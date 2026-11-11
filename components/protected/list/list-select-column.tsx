"use client"

import type { DisplayColumnDef, RowData } from "@tanstack/react-table"

import { Checkbox } from "@/components/ui/checkbox"

import type { listTableFeatures } from "./list-table-features"

type SelectColumnOptions<TData extends RowData> = {
  /** Whether anyone may select at all; rows still decide for themselves. */
  canSelect: boolean
  /** "Selecionar todos os clientes carregados": the header selects loaded rows */
  allLabel: string
  rowLabel: (row: TData) => string
}

/** The checkbox column every list opens with. Pass it to `helper.display`. */
export function selectColumnDef<TData extends RowData>({
  canSelect,
  allLabel,
  rowLabel,
}: SelectColumnOptions<TData>): DisplayColumnDef<
  typeof listTableFeatures,
  TData
> {
  return {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        aria-label={allLabel}
        checked={table.getIsAllRowsSelected()}
        indeterminate={
          table.getIsSomeRowsSelected() && !table.getIsAllRowsSelected()
        }
        // A page where no row may be selected would leave an enabled box
        // that does nothing.
        disabled={
          !canSelect ||
          !table.getRowModel().rows.some((row) => row.getCanSelect())
        }
        onCheckedChange={(checked) =>
          table.toggleAllRowsSelected(checked === true)
        }
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label={rowLabel(row.original)}
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onCheckedChange={(checked) => row.toggleSelected(checked === true)}
      />
    ),
  }
}

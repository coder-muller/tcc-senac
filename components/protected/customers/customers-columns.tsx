"use client"

import Link from "next/link"
import { createColumnHelper } from "@tanstack/react-table"

import { formatDocument, formatPhone } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import type { CustomerListItem } from "@/server/customers/customer-schema"
import { Checkbox } from "@/components/ui/checkbox"

import { CustomerRowActions } from "./customer-row-actions"
import { customersTableFeatures } from "./customers-table-features"

const columnHelper = createColumnHelper<
  typeof customersTableFeatures,
  CustomerListItem
>()

function EmptyValue() {
  return <span className="text-muted-foreground">—</span>
}

export type CustomersColumnsProps = {
  canUpdate: boolean
  canDelete: boolean
  busyCustomerIds: ReadonlySet<string>
  onEdit: (customer: CustomerListItem) => void
  onDelete: (customers: CustomerListItem[]) => void
}

export function buildCustomersColumns({
  canUpdate,
  canDelete,
  busyCustomerIds,
  onEdit,
  onDelete,
}: CustomersColumnsProps) {
  return columnHelper.columns([
    columnHelper.display({
      id: "select",
      header: ({ table }) => (
        <Checkbox
          aria-label="Selecionar todos os clientes da página"
          checked={table.getIsAllRowsSelected()}
          indeterminate={
            table.getIsSomeRowsSelected() && !table.getIsAllRowsSelected()
          }
          disabled={!canDelete}
          onCheckedChange={(checked) =>
            table.toggleAllRowsSelected(checked === true)
          }
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label={`Selecionar ${row.original.name}`}
          checked={row.getIsSelected()}
          disabled={!row.getCanSelect()}
          onCheckedChange={(checked) => row.toggleSelected(checked === true)}
        />
      ),
    }),
    columnHelper.accessor("name", {
      id: "customer",
      header: "Cliente",
      cell: ({ row }) => {
        const customer = row.original

        return (
          // Fixed to the two-line height so a customer without an e-mail
          // takes the same row as one with it; the name centers in the gap.
          <div className="flex h-9 min-w-0 flex-col justify-center">
            <Link
              href={`/customers/${customer.id}`}
              className={cn(
                "block truncate font-medium outline-none focus-visible:underline focus-visible:underline-offset-2",
                customer.hasOverdueInstallments
                  ? "text-destructive"
                  : customer.hasOpenInstallments
                    ? "text-calendar-waiting"
                    : "text-foreground"
              )}
            >
              {customer.name}
            </Link>
            {customer.email ? (
              <span className="block truncate text-xs text-muted-foreground">
                {customer.email}
              </span>
            ) : null}
          </div>
        )
      },
    }),
    columnHelper.accessor("document", {
      header: "Documento",
      cell: ({ getValue }) => {
        const document = getValue()

        return document ? (
          <span className="tabular-nums">{formatDocument(document)}</span>
        ) : (
          <EmptyValue />
        )
      },
    }),
    columnHelper.accessor("phone", {
      header: "Telefone",
      cell: ({ getValue }) => {
        const phone = getValue()

        return phone ? (
          <span className="tabular-nums">{formatPhone(phone)}</span>
        ) : (
          <EmptyValue />
        )
      },
    }),
    columnHelper.display({
      id: "actions",
      cell: ({ row }) => {
        const customer = row.original

        if (!canUpdate && !canDelete) {
          return null
        }

        return (
          // Shown by default; hidden until hover only where hovering
          // exists, so touch keeps it.
          <span className="inline-flex opacity-100 transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0">
            <CustomerRowActions
              customer={customer}
              canUpdate={canUpdate}
              canDelete={canDelete}
              isBusy={busyCustomerIds.has(customer.id)}
              onEdit={() => onEdit(customer)}
              onDelete={() => onDelete([customer])}
            />
          </span>
        )
      },
    }),
  ])
}

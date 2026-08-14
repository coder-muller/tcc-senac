"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"

import type { Customer } from "@/lib/db/schema"
import { formatDocument, formatPhone } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { CustomerRowActions } from "./customer-row-actions"

function EmptyValue() {
  return <span className="text-muted-foreground">—</span>
}

function isRowInteractive(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(target.closest("a, button, [role='menuitem']"))
  )
}

type CustomersTableProps = {
  customers: Customer[]
  isFetching: boolean
  canUpdate: boolean
  canDelete: boolean
  onEdit: (customer: Customer) => void
  onDelete: (customerId: string) => Promise<void>
  deletingCustomerId: string | null
}

export function CustomersTable({
  customers,
  isFetching,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  deletingCustomerId,
}: CustomersTableProps) {
  const router = useRouter()

  return (
    <div
      className={cn(
        "rounded-lg border border-border p-2 md:p-4",
        isFetching && "animate-pulse"
      )}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Cliente</TableHead>
            <TableHead>Telefone</TableHead>
            <TableHead>Documento</TableHead>
            <TableHead className="w-10 text-center">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {customers.map((customer) => (
            <TableRow
              key={customer.id}
              className="cursor-pointer"
              onClick={(event) => {
                if (isRowInteractive(event.target)) return
                router.push(`/customers/${customer.id}`)
              }}
            >
              <TableCell>
                <div className="flex max-w-xs min-w-40 flex-col gap-0.5">
                  <Link
                    href={`/customers/${customer.id}`}
                    className="truncate text-sm font-medium outline-none focus-visible:underline focus-visible:underline-offset-2"
                  >
                    {customer.name}
                  </Link>
                  {customer.email ? (
                    <p className="truncate text-xs text-muted-foreground">
                      {customer.email}
                    </p>
                  ) : null}
                </div>
              </TableCell>
              <TableCell>
                {customer.phone ? (
                  <span className="tabular-nums">
                    {formatPhone(customer.phone)}
                  </span>
                ) : (
                  <EmptyValue />
                )}
              </TableCell>
              <TableCell>
                {customer.document ? (
                  <span className="tabular-nums">
                    {formatDocument(customer.document)}
                  </span>
                ) : (
                  <EmptyValue />
                )}
              </TableCell>
              <TableCell className="text-center">
                <CustomerRowActions
                  customer={customer}
                  canUpdate={canUpdate}
                  canDelete={canDelete}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  isDeleting={deletingCustomerId === customer.id}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

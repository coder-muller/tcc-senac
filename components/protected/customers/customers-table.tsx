"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"

import type { Customer } from "@/lib/db/schema"
import { formatDocument, formatPhone } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import type { CustomerListItem } from "@/server/customers/customer-schema"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

function isRowInteractive(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(
      target.closest("a, button, [role='menuitem'], input, textarea, select")
    )
  )
}

type CustomersTableProps = {
  customers: CustomerListItem[]
  canUpdate: boolean
  canDelete: boolean
  onEdit: (customer: Customer) => void
  onDelete: (customerId: string) => Promise<void>
  deletingCustomerId: string | null
}

export function CustomersTable({
  customers,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  deletingCustomerId,
}: CustomersTableProps) {
  const router = useRouter()
  const showActions = canUpdate || canDelete

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="px-4 text-muted-foreground">Cliente</TableHead>
          <TableHead className="px-4 text-muted-foreground">Telefone</TableHead>
          <TableHead className="px-4 text-muted-foreground">
            Documento
          </TableHead>
          {showActions ? (
            <TableHead className="w-12 px-4">
              <span className="sr-only">Ações</span>
            </TableHead>
          ) : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {customers.map((customer) => (
          <TableRow
            key={customer.id}
            className="group/row cursor-pointer"
            onClick={(event) => {
              if (isRowInteractive(event.target)) return
              router.push(`/customers/${customer.id}`)
            }}
          >
            <TableCell className="px-4 py-3">
              <div className="flex max-w-xs min-w-40 items-center gap-3">
                <Avatar>
                  <AvatarFallback className="text-xs font-medium">
                    {getInitials(customer.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <Link
                    href={`/customers/${customer.id}`}
                    className={cn(
                      "truncate text-sm font-medium outline-none focus-visible:underline focus-visible:underline-offset-2",
                      customer.hasOverdueInstallments
                        ? "text-destructive"
                        : customer.hasOpenInstallments &&
                            "text-calendar-waiting"
                    )}
                  >
                    {customer.name}
                  </Link>
                  {customer.email ? (
                    <p className="truncate text-xs text-muted-foreground">
                      {customer.email}
                    </p>
                  ) : null}
                </div>
              </div>
            </TableCell>
            <TableCell className="px-4 py-3">
              {customer.phone ? (
                <span className="text-muted-foreground tabular-nums">
                  {formatPhone(customer.phone)}
                </span>
              ) : (
                <EmptyValue />
              )}
            </TableCell>
            <TableCell className="px-4 py-3">
              {customer.document ? (
                <span className="text-muted-foreground tabular-nums">
                  {formatDocument(customer.document)}
                </span>
              ) : (
                <EmptyValue />
              )}
            </TableCell>
            {showActions ? (
              <TableCell className="w-12 px-4 py-3 text-right">
                <CustomerRowActions
                  customer={customer}
                  canUpdate={canUpdate}
                  canDelete={canDelete}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  isDeleting={deletingCustomerId === customer.id}
                />
              </TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { format, isSameYear } from "date-fns"
import { ptBR } from "date-fns/locale"
import { PAYMENT_METHOD_LABEL } from "@/lib/finances/payment-method"
import { formatBRL, parseDateValue } from "@/lib/formatters"
import { paymentKindLabel, type CustomerPayment } from "@/lib/payments"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

import {
  CustomerPaymentRowActions,
  type PaymentPermissions,
} from "./customer-payment-row-actions"
import { selectColumnDef } from "@/components/protected/list/list-select-column"
import { listTableFeatures } from "@/components/protected/list/list-table-features"
import { HugeiconsIcon } from "@hugeicons/react"
import { CheckmarkBadgeIcon } from "@hugeicons/core-free-icons"

const columnHelper = createColumnHelper<
  typeof listTableFeatures,
  CustomerPayment
>()

// The title takes the widest share; the kind leaves first on phones, then
// the status, whose colour the amount carries anyway.
export const paymentColumnClassName: Record<string, string> = {
  select: "w-10 pr-0 pl-4",
  payment: "min-w-52 md:w-[40%]",
  kind: "hidden w-[14%] md:table-cell",
  date: "w-[20%] whitespace-nowrap",
  status: "hidden w-[16%] sm:table-cell",
  amount: "w-[14%] text-right whitespace-nowrap",
  actions: "w-14 pr-3 text-right",
}

function formatPaymentDay(value: string) {
  const date = parseDateValue(value)

  if (!date) return null

  const pattern = isSameYear(date, new Date()) ? "d MMM" : "d MMM yyyy"

  return format(date, pattern, { locale: ptBR }).replace(".", "")
}

/** Every session of a package shares the title; the day tells them apart. */
function formatSessionDay(date: Date) {
  const pattern = isSameYear(date, new Date())
    ? "EEE, d MMM 'às' HH:mm"
    : "d MMM yyyy 'às' HH:mm"

  return format(date, pattern, { locale: ptBR }).replaceAll(".", "")
}

/**
 * Deliberately uncolored: red is reserved for what is overdue. The method
 * and the day it landed live in the tooltip.
 */
function PaidMark({ payment }: { payment: CustomerPayment }) {
  const paidOn = parseDateValue(payment.paidOn)
  const methodLabel = payment.paymentMethod
    ? PAYMENT_METHOD_LABEL[payment.paymentMethod]
    : null

  const label = [
    paidOn
      ? `Pago em ${format(paidOn, "d 'de' MMMM 'de' yyyy", { locale: ptBR })}`
      : "Pago",
    methodLabel,
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span className="inline-flex h-5 items-center gap-1 rounded-full bg-muted px-2 text-[11px] font-medium text-muted-foreground" />
        }
      >
        <HugeiconsIcon
          icon={CheckmarkBadgeIcon}
          strokeWidth={2}
          aria-hidden
          className="size-3"
        />
        Pago
        <span className="sr-only">{label}</span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function PaymentStatus({ payment }: { payment: CustomerPayment }) {
  if (payment.eventCanceledAt !== null && payment.seriesId === null) {
    return (
      <span className="inline-flex h-5 items-center rounded-full bg-muted px-2 text-[11px] font-medium whitespace-nowrap text-muted-foreground">
        Evento cancelado
      </span>
    )
  }

  if (payment.status === "overdue") {
    return (
      <span className="inline-flex h-5 items-center rounded-full bg-destructive/10 px-2 text-[11px] font-medium text-destructive">
        Vencido
      </span>
    )
  }

  if (payment.status === "paid") {
    return <PaidMark payment={payment} />
  }

  return (
    <span className="inline-flex h-5 items-center rounded-full bg-calendar-waiting/10 px-2 text-[11px] font-medium text-calendar-waiting">
      A vencer
    </span>
  )
}

export type CustomerPaymentColumnsProps = {
  permissions: PaymentPermissions
  canSelect: boolean
  busyPaymentIds: ReadonlySet<string>
  onPay: (payment: CustomerPayment) => void
  onEdit: (payment: CustomerPayment) => void
  onUnpay: (payment: CustomerPayment) => void
  onDelete: (payments: CustomerPayment[]) => void
}

export function buildCustomerPaymentColumns({
  permissions,
  canSelect,
  busyPaymentIds,
  onPay,
  onEdit,
  onUnpay,
  onDelete,
}: CustomerPaymentColumnsProps) {
  return columnHelper.columns([
    columnHelper.display(
      selectColumnDef<CustomerPayment>({
        canSelect,
        allLabel: "Selecionar todos os pagamentos da página",
        rowLabel: (payment) =>
          `Selecionar ${paymentKindLabel(payment)} de ${payment.title}`,
      })
    ),
    columnHelper.accessor("title", {
      id: "payment",
      header: "Pagamento",
      cell: ({ row }) => {
        const payment = row.original
        const isPaid = payment.status === "paid"
        const sessionDay =
          payment.seriesId && payment.eventStart
            ? formatSessionDay(payment.eventStart)
            : null
        const canceled = Boolean(payment.seriesId && payment.eventCanceledAt)
        const detail = [sessionDay, canceled ? "cancelada" : null]
          .filter(Boolean)
          .join(" · ")

        return (
          <div className="flex h-9 min-w-0 flex-col justify-center">
            <span
              className={cn(
                "truncate font-medium",
                isPaid && "text-muted-foreground"
              )}
              title={payment.title}
            >
              {payment.title}
            </span>
            <span className="truncate text-xs text-muted-foreground md:hidden">
              {paymentKindLabel(payment)}
              {detail ? ` · ${detail}` : null}
            </span>
            {detail ? (
              <span className="hidden truncate text-xs text-muted-foreground md:inline">
                {detail}
              </span>
            ) : null}
          </div>
        )
      },
    }),
    columnHelper.display({
      id: "kind",
      header: "Parcela",
      cell: ({ row }) => (
        <span className="text-muted-foreground tabular-nums">
          {paymentKindLabel(row.original)}
        </span>
      ),
    }),
    columnHelper.accessor("sortDate", {
      id: "date",
      header: "Data",
      cell: ({ row }) => {
        const payment = row.original
        const label = formatPaymentDay(payment.sortDate)

        return (
          <div className="flex flex-col">
            <time dateTime={payment.sortDate} className="tabular-nums">
              {label ?? "—"}
            </time>
            <span className="text-xs text-muted-foreground">
              {payment.status === "paid" ? "Pagamento" : "Vencimento"}
            </span>
          </div>
        )
      },
    }),
    columnHelper.display({
      id: "status",
      header: "Status",
      cell: ({ row }) => <PaymentStatus payment={row.original} />,
    }),
    columnHelper.accessor("amount", {
      id: "amount",
      header: () => <span className="block text-right">Valor</span>,
      cell: ({ row }) => {
        const payment = row.original
        const isPaid = payment.status === "paid"
        const isOverdue = payment.status === "overdue"

        return (
          <span
            className={cn(
              "tabular-nums",
              isPaid ? "text-muted-foreground" : "font-medium",
              isOverdue && "text-destructive"
            )}
          >
            {formatBRL(payment.paidAmount ?? payment.amount)}
          </span>
        )
      },
    }),
    columnHelper.display({
      id: "actions",
      cell: ({ row }) => {
        const payment = row.original

        return (
          <span className="inline-flex opacity-100 transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0">
            <CustomerPaymentRowActions
              payment={payment}
              permissions={permissions}
              isBusy={busyPaymentIds.has(payment.id)}
              onPay={() => onPay(payment)}
              onEdit={() => onEdit(payment)}
              onUnpay={() => onUnpay(payment)}
              onDelete={() => onDelete([payment])}
            />
          </span>
        )
      },
    }),
  ])
}

// The actions column is always there: opening the calendar needs no permission.
export function CustomerPaymentSkeletonRows() {
  return Array.from({ length: 5 }, (_, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={paymentColumnClassName.select}>
        <Skeleton className="size-4 rounded-[4px]" />
      </TableCell>
      <TableCell className={paymentColumnClassName.payment}>
        <Skeleton className="h-3.5 w-44" />
      </TableCell>
      <TableCell className={paymentColumnClassName.kind}>
        <Skeleton className="h-3.5 w-10" />
      </TableCell>
      <TableCell className={paymentColumnClassName.date}>
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="h-3 w-12" />
        </div>
      </TableCell>
      <TableCell className={paymentColumnClassName.status}>
        <Skeleton className="h-5 w-16 rounded-full" />
      </TableCell>
      <TableCell className={paymentColumnClassName.amount}>
        <Skeleton className="ml-auto h-3.5 w-20" />
      </TableCell>
      <TableCell className={paymentColumnClassName.actions} />
    </TableRow>
  ))
}

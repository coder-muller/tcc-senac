"use client"

import type { ReactNode } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { ChevronDownIcon } from "lucide-react"

import {
  canonicalAmountToCents,
  formatBRL,
  toBRLAmountString,
} from "@/lib/formatters"
import type { CustomerPayment, CustomerPaymentEventGroup } from "@/lib/payments"
import { cn } from "@/lib/utils"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

import { CustomerPaymentRow } from "./customer-payment-row"
import {
  collapsiblePanelClassName,
  collapsibleTriggerClassName,
} from "./customer-payments-collapsible"

type PaymentRowHandlers = {
  canUpdate: boolean
  canDelete: boolean
  pendingId: string | null
  onPay: (payment: CustomerPayment) => void
  onEdit: (payment: CustomerPayment) => void
  onUnpay: (payment: CustomerPayment) => Promise<void>
  onDelete: (payment: CustomerPayment) => Promise<void>
}

type CustomerPaymentsEventCardProps = PaymentRowHandlers & {
  group: CustomerPaymentEventGroup
}

type CustomerPaymentsUnlinkedCardProps = PaymentRowHandlers & {
  payments: CustomerPayment[]
}

/** Every payment of a card is loaded at once, so it can total itself. */
function summarize(payments: CustomerPayment[]) {
  let openCents = 0
  let overdueCount = 0

  for (const payment of payments) {
    if (payment.status === "paid") continue

    openCents += canonicalAmountToCents(payment.amount)

    if (payment.status === "overdue") {
      overdueCount += 1
    }
  }

  return { openCents, overdueCount }
}

function PaymentsCard({
  title,
  subtitle,
  payments,
  showEvent,
  canUpdate,
  canDelete,
  pendingId,
  onPay,
  onEdit,
  onUnpay,
  onDelete,
}: PaymentRowHandlers & {
  title: string
  subtitle: ReactNode
  payments: CustomerPayment[]
  /** The event card names its event once in the header; the rows repeat
   * nothing. An event-less card has a different name on every row. */
  showEvent: boolean
}) {
  const { openCents, overdueCount } = summarize(payments)
  const isSettled = openCents === 0

  return (
    <Collapsible defaultOpen className="group/collapsible">
      <Card className="gap-0 py-2">
        <CollapsibleTrigger
          nativeButton={false}
          render={<CardHeader />}
          className={collapsibleTriggerClassName}
        >
          <div className="flex min-w-0 flex-col gap-0.5">
            <CardTitle className="truncate">{title}</CardTitle>
            <span className="text-xs text-muted-foreground tabular-nums">
              {subtitle}
            </span>
          </div>
          <CardAction className="row-span-2 flex items-center gap-2 self-center">
            <span
              className={cn(
                "text-xs tabular-nums",
                overdueCount > 0 ? "text-destructive" : "text-muted-foreground"
              )}
            >
              {isSettled
                ? "Quitado"
                : `${formatBRL(toBRLAmountString(openCents))} em aberto`}
              {overdueCount > 0
                ? ` · ${overdueCount} ${overdueCount === 1 ? "vencida" : "vencidas"}`
                : ""}
            </span>
            <ChevronDownIcon
              aria-hidden
              className="size-4 text-muted-foreground transition-transform duration-200 ease-out-strong group-data-open/collapsible:rotate-180 motion-reduce:transition-none"
            />
          </CardAction>
        </CollapsibleTrigger>
        <CollapsibleContent className={collapsiblePanelClassName}>
          <CardContent className="gap-1 pt-3 pb-4">
            <div className="flex flex-col">
              {payments.map((payment) => (
                <CustomerPaymentRow
                  key={`${payment.source}-${payment.id}`}
                  payment={payment}
                  showEvent={showEvent}
                  canUpdate={canUpdate}
                  canDelete={canDelete}
                  isPending={pendingId === payment.id}
                  onPay={onPay}
                  onEdit={onEdit}
                  onUnpay={onUnpay}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}

export function CustomerPaymentsEventCard({
  group,
  ...handlers
}: CustomerPaymentsEventCardProps) {
  return (
    <PaymentsCard
      title={group.eventTitle}
      subtitle={`${format(group.eventStart, "d 'de' MMMM 'de' yyyy", {
        locale: ptBR,
      })}${group.eventCanceledAt ? " · Evento cancelado" : ""}`}
      payments={group.payments}
      showEvent={false}
      {...handlers}
    />
  )
}

/** The payments booked on the customer alone, gathered after every event. */
export function CustomerPaymentsUnlinkedCard({
  payments,
  ...handlers
}: CustomerPaymentsUnlinkedCardProps) {
  return (
    <PaymentsCard
      title="Sem evento"
      subtitle={
        payments.length === 1
          ? "1 pagamento avulso"
          : `${payments.length} pagamentos avulsos`
      }
      payments={payments}
      showEvent
      {...handlers}
    />
  )
}

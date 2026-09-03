"use client"

import { ChevronDownIcon, type LucideIcon } from "lucide-react"

import type { CustomerPaymentSection } from "@/hooks/use-customer-payments"
import { formatBRL } from "@/lib/formatters"
import type { CustomerPayment, CustomerPaymentTotal } from "@/lib/payments"
import { ListEmptyState } from "@/components/protected/settings/shared/list-empty-state"
import { Button } from "@/components/ui/button"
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

type CustomerPaymentsSectionProps = {
  title: string
  total: CustomerPaymentTotal
  section: CustomerPaymentSection
  emptyState: { icon: LucideIcon; title: string; description: string }
  defaultOpen: boolean
  canUpdate: boolean
  canDelete: boolean
  pendingId: string | null
  onPay: (payment: CustomerPayment) => void
  onEdit: (payment: CustomerPayment) => void
  onUnpay: (payment: CustomerPayment) => Promise<void>
  onDelete: (payment: CustomerPayment) => Promise<void>
}

function formatCount(count: number) {
  return count === 1 ? "1 pagamento" : `${count} pagamentos`
}

export function CustomerPaymentsSection({
  title,
  total,
  section,
  emptyState,
  defaultOpen,
  canUpdate,
  canDelete,
  pendingId,
  onPay,
  onEdit,
  onUnpay,
  onDelete,
}: CustomerPaymentsSectionProps) {
  return (
    <Collapsible defaultOpen={defaultOpen} className="group/collapsible">
      <Card className="gap-0 py-2">
        <CollapsibleTrigger
          nativeButton={false}
          render={<CardHeader />}
          className={collapsibleTriggerClassName}
        >
          <CardTitle>{title}</CardTitle>
          <CardAction className="row-span-1 flex items-center gap-2 self-center">
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatCount(total.count)}
              {total.count > 0 ? ` · ${formatBRL(total.amount)}` : ""}
            </span>
            <ChevronDownIcon
              aria-hidden
              className="size-4 text-muted-foreground transition-transform duration-200 ease-out-strong group-data-open/collapsible:rotate-180 motion-reduce:transition-none"
            />
          </CardAction>
        </CollapsibleTrigger>
        <CollapsibleContent className={collapsiblePanelClassName}>
          <CardContent className="gap-1 pt-3 pb-4">
            {section.payments.length > 0 ? (
              <div className="flex flex-col">
                {section.payments.map((payment) => (
                  <CustomerPaymentRow
                    key={`${payment.source}-${payment.id}`}
                    payment={payment}
                    canUpdate={canUpdate}
                    canDelete={canDelete}
                    isPending={pendingId === payment.id}
                    onPay={onPay}
                    onEdit={onEdit}
                    onUnpay={onUnpay}
                    onDelete={onDelete}
                  />
                ))}

                {section.hasMore ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="mt-3 self-start text-muted-foreground"
                    disabled={section.isFetchingMore}
                    onClick={section.fetchMore}
                  >
                    {section.isFetchingMore ? "Carregando..." : "Carregar mais"}
                  </Button>
                ) : null}
              </div>
            ) : (
              <ListEmptyState
                icon={emptyState.icon}
                title={emptyState.title}
                description={emptyState.description}
              />
            )}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}

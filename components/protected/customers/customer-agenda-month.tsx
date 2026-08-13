"use client"

import { useState } from "react"
import { ChevronDownIcon, RefreshCcwIcon } from "lucide-react"

import { formatMonthKey } from "@/lib/customers/agenda"
import { useCustomerMonthEvents } from "@/hooks/use-customer-agenda"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Skeleton } from "@/components/ui/skeleton"

import { CustomerAgendaEvent } from "./customer-agenda-event"

const panelClassName =
  "h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-200 ease-out-strong data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-[opacity] [&[hidden]:not([hidden='until-found'])]:hidden"

type CustomerAgendaMonthProps = {
  customerId: string
  month: string
  count: number
  timeZone: string
  defaultOpen: boolean
}

export function CustomerAgendaMonth({
  customerId,
  month,
  count,
  timeZone,
  defaultOpen,
}: CustomerAgendaMonthProps) {
  const [open, setOpen] = useState(defaultOpen)
  const { data, isLoading, error, refetch } = useCustomerMonthEvents(
    customerId,
    month,
    timeZone,
    open
  )
  const skeletonCount = Math.min(5, Math.max(2, count))

  return (
    <Collapsible
      className="group/month"
      open={open}
      onOpenChange={(nextOpen) => setOpen(nextOpen)}
    >
      <CollapsibleTrigger className="relative -mx-2 flex min-h-10 w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-1 text-left transition-colors duration-150 ease-out outline-none hover:bg-muted/60 focus-visible:bg-muted/60">
        <span
          aria-hidden
          className="relative z-10 size-2.5 shrink-0 rounded-full bg-foreground ring-4 ring-background"
        />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {formatMonthKey(month)}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {count}
        </span>
        <ChevronDownIcon
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out-strong group-data-open/month:rotate-180 motion-reduce:transition-none"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className={panelClassName}>
        <div className="flex flex-col ps-6 pb-2">
          {isLoading ? (
            Array.from({ length: skeletonCount }).map((_, index) => (
              <div
                key={index}
                className="flex min-h-11 items-center gap-3 px-2 py-1.5"
              >
                <div className="flex w-8 flex-col gap-1">
                  <Skeleton className="h-3.5 w-4" />
                  <Skeleton className="h-2.5 w-6" />
                </div>
                <Skeleton className="size-1.5 rounded-full" />
                <Skeleton className="h-3 flex-1" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))
          ) : error ? (
            <div className="flex items-center justify-between gap-2 px-1 py-2">
              <p className="text-sm text-muted-foreground">
                Não foi possível carregar este mês.
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void refetch()}
              >
                <RefreshCcwIcon data-icon="inline-start" />
                Tentar de novo
              </Button>
            </div>
          ) : (
            (data ?? []).map((event) => (
              <CustomerAgendaEvent key={event.id} event={event} />
            ))
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

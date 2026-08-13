"use client"

import { CalendarDaysIcon } from "lucide-react"

import { useCustomerAgenda } from "@/hooks/use-customer-agenda"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"

import { CustomerAgendaEvent } from "./customer-agenda-event"
import { CustomerAgendaMonth } from "./customer-agenda-month"

type CustomerAgendaPanelProps = {
  customerId: string
}

function AgendaListSkeleton() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-20" />
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="flex min-h-10 items-center gap-3 px-1">
            <Skeleton className="size-2 rounded-full" />
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-3 flex-1" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-24" />
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-full rounded-md" />
        ))}
      </div>
    </div>
  )
}

export function CustomerAgendaPanel({ customerId }: CustomerAgendaPanelProps) {
  const {
    timeZone,
    upcoming,
    isLoadingUpcoming,
    errorUpcoming,
    refetchUpcoming,
    hasMoreUpcoming,
    isFetchingMoreUpcoming,
    fetchMoreUpcoming,
    pastMonths,
    isLoadingPastMonths,
    errorPastMonths,
    refetchPastMonths,
  } = useCustomerAgenda(customerId, true)

  const isLoading = isLoadingUpcoming || isLoadingPastMonths
  const bothFailed = Boolean(errorUpcoming && errorPastMonths)

  function handleRetry() {
    void refetchUpcoming()
    void refetchPastMonths()
  }

  if (isLoading) {
    return (
      <section
        role="tabpanel"
        id="customer-panel-agenda"
        aria-labelledby="customer-tab-agenda"
      >
        <AgendaListSkeleton />
      </section>
    )
  }

  if (bothFailed) {
    return (
      <section
        role="tabpanel"
        id="customer-panel-agenda"
        aria-labelledby="customer-tab-agenda"
      >
        <ListErrorState
          title="Não foi possível carregar a agenda"
          onRetry={handleRetry}
        />
      </section>
    )
  }

  const hasUpcoming = upcoming.length > 0
  const hasPast = pastMonths.length > 0

  if (!hasUpcoming && !hasPast && !errorUpcoming && !errorPastMonths) {
    return (
      <section
        role="tabpanel"
        id="customer-panel-agenda"
        aria-labelledby="customer-tab-agenda"
      >
        <Empty className="border-0">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarDaysIcon />
            </EmptyMedia>
            <EmptyTitle>Nenhum agendamento</EmptyTitle>
            <EmptyDescription>
              Os eventos deste cliente aparecem aqui quando forem marcados no
              calendário.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </section>
    )
  }

  return (
    <section
      role="tabpanel"
      id="customer-panel-agenda"
      aria-labelledby="customer-tab-agenda"
      className="flex flex-col gap-8"
    >
      <div className="flex flex-col gap-2">
        <h2 className="text-xs font-medium tracking-wide text-muted-foreground">
          Próximos
        </h2>
        {errorUpcoming ? (
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Não foi possível carregar os próximos.
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void refetchUpcoming()}
            >
              Tentar de novo
            </Button>
          </div>
        ) : hasUpcoming ? (
          <>
            <div className="flex flex-col">
              {upcoming.map((event) => (
                <CustomerAgendaEvent key={event.id} event={event} />
              ))}
            </div>
            {hasMoreUpcoming ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="self-start"
                disabled={isFetchingMoreUpcoming}
                onClick={() => void fetchMoreUpcoming()}
              >
                {isFetchingMoreUpcoming ? "Carregando..." : "Ver mais"}
              </Button>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Nenhum agendamento à frente.
          </p>
        )}
      </div>

      {errorPastMonths ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-xs font-medium text-muted-foreground">
            Anteriores
          </h2>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Não foi possível carregar os anteriores.
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void refetchPastMonths()}
            >
              Tentar de novo
            </Button>
          </div>
        </div>
      ) : hasPast ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-xs font-medium tracking-wide text-muted-foreground">
            Anteriores
          </h2>
          <div className="relative">
            <div
              aria-hidden
              className="absolute top-3 bottom-3 left-[4px] w-px bg-border"
            />
            <div className="flex flex-col">
              {pastMonths.map((month, index) => (
                <CustomerAgendaMonth
                  key={month.month}
                  customerId={customerId}
                  month={month.month}
                  count={month.count}
                  timeZone={timeZone}
                  defaultOpen={index === 0}
                />
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

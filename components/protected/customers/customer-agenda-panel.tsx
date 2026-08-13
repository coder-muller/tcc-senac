"use client"

import Link from "next/link"
import { ArrowRightIcon, CalendarDaysIcon } from "lucide-react"

import { useCustomerAgenda } from "@/hooks/use-customer-agenda"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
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

function SectionCount({ count }: { count: number }) {
  return (
    <span className="text-sm text-muted-foreground tabular-nums">{count}</span>
  )
}

function SectionError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <p className="text-sm text-muted-foreground">
        Não foi possível carregar esta seção.
      </p>
      <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
        Tentar de novo
      </Button>
    </div>
  )
}

function AgendaListSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-44 w-full rounded-xl" />
      <Skeleton className="h-56 w-full rounded-xl" />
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
  const pastCount = pastMonths.reduce((total, month) => total + month.count, 0)

  if (!hasUpcoming && !hasPast && !errorUpcoming && !errorPastMonths) {
    return (
      <section
        role="tabpanel"
        id="customer-panel-agenda"
        aria-labelledby="customer-tab-agenda"
      >
        <Empty className="min-h-72 border-0">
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
          <EmptyContent>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={
                <Link href="/calendar">
                  Abrir calendário
                  <ArrowRightIcon data-icon="inline-end" />
                </Link>
              }
            />
          </EmptyContent>
        </Empty>
      </section>
    )
  }

  return (
    <section
      role="tabpanel"
      id="customer-panel-agenda"
      aria-labelledby="customer-tab-agenda"
      className="flex flex-col gap-4"
    >
      <Card>
        <CardHeader>
          <CardTitle>Próximos</CardTitle>
          {hasUpcoming ? (
            <CardAction className="self-center">
              <SectionCount count={upcoming.length} />
            </CardAction>
          ) : null}
        </CardHeader>
        <CardContent className="gap-1">
          {errorUpcoming ? (
            <SectionError onRetry={() => void refetchUpcoming()} />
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
                  className="mt-2 self-start"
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
        </CardContent>
      </Card>

      {errorPastMonths ? (
        <Card>
          <CardHeader>
            <CardTitle>Anteriores</CardTitle>
          </CardHeader>
          <CardContent>
            <SectionError onRetry={() => void refetchPastMonths()} />
          </CardContent>
        </Card>
      ) : hasPast ? (
        <Card>
          <CardHeader>
            <CardTitle>Anteriores</CardTitle>
            <CardAction className="self-center">
              <SectionCount count={pastCount} />
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <div
                aria-hidden
                className="absolute top-3 bottom-3 left-1 w-px bg-border"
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
          </CardContent>
        </Card>
      ) : null}
    </section>
  )
}

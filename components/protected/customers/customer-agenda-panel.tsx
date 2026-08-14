"use client"

import Link from "next/link"
import { ArrowRightIcon, CalendarDaysIcon } from "lucide-react"

import { formatMonthKey, groupEventsByMonth } from "@/lib/customers/agenda"
import { useCustomerAgenda } from "@/hooks/use-customer-agenda"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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

type CustomerAgendaPanelProps = {
  customerId: string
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

function LoadMoreButton({
  isLoading,
  onClick,
}: {
  isLoading: boolean
  onClick: () => void
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="mt-3 self-start text-muted-foreground"
      disabled={isLoading}
      onClick={onClick}
    >
      {isLoading ? "Carregando..." : "Carregar mais"}
    </Button>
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
    upcoming,
    isLoadingUpcoming,
    errorUpcoming,
    refetchUpcoming,
    hasMoreUpcoming,
    isFetchingMoreUpcoming,
    fetchMoreUpcoming,
    past,
    isLoadingPast,
    errorPast,
    refetchPast,
    hasMorePast,
    isFetchingMorePast,
    fetchMorePast,
  } = useCustomerAgenda(customerId, true)

  const isLoading = isLoadingUpcoming || isLoadingPast
  const hasUpcoming = upcoming.length > 0
  const hasPast = past.length > 0
  const bothFailed = Boolean(
    errorUpcoming && errorPast && !hasUpcoming && !hasPast
  )
  const pastMonths = groupEventsByMonth(past)

  function handleRetry() {
    void refetchUpcoming()
    void refetchPast()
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

  if (!hasUpcoming && !hasPast && !errorUpcoming && !errorPast) {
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
        </CardHeader>
        <CardContent className="gap-1">
          {errorUpcoming && !hasUpcoming ? (
            <SectionError onRetry={() => void refetchUpcoming()} />
          ) : hasUpcoming ? (
            <>
              <div className="flex flex-col">
                {upcoming.map((event) => (
                  <CustomerAgendaEvent key={event.id} event={event} />
                ))}
              </div>
              {hasMoreUpcoming ? (
                <LoadMoreButton
                  isLoading={isFetchingMoreUpcoming}
                  onClick={() => void fetchMoreUpcoming()}
                />
              ) : null}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhum agendamento à frente.
            </p>
          )}
        </CardContent>
      </Card>

      {errorPast && !hasPast ? (
        <Card>
          <CardHeader>
            <CardTitle>Anteriores</CardTitle>
          </CardHeader>
          <CardContent>
            <SectionError onRetry={() => void refetchPast()} />
          </CardContent>
        </Card>
      ) : hasPast ? (
        <Card>
          <CardHeader>
            <CardTitle>Anteriores</CardTitle>
          </CardHeader>
          <CardContent className="gap-1">
            <div className="flex flex-col gap-5">
              {pastMonths.map((group) => (
                <div key={group.month} className="flex flex-col">
                  <h3 className="px-2 pb-1 text-sm font-medium">
                    {formatMonthKey(group.month)}
                  </h3>
                  {group.events.map((event) => (
                    <CustomerAgendaEvent key={event.id} event={event} />
                  ))}
                </div>
              ))}
            </div>
            {hasMorePast ? (
              <LoadMoreButton
                isLoading={isFetchingMorePast}
                onClick={() => void fetchMorePast()}
              />
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </section>
  )
}

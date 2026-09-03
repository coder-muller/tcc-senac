"use client"

import { useEffect } from "react"
import Link from "next/link"
import {
  ArrowRightIcon,
  CalendarCheck2Icon,
  CalendarDaysIcon,
  ChevronDownIcon,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import type { CalendarEvent } from "@/lib/calendar"
import { formatEventCount } from "@/lib/customers/agenda"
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { ListEmptyState } from "@/components/protected/settings/shared/list-empty-state"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"

import { CustomerAgendaEvent } from "./customer-agenda-event"

const collapsibleTriggerClassName =
  "mx-2 cursor-pointer items-center gap-0 rounded-lg px-4 py-2 transition-colors duration-150 ease-out-strong outline-none select-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-muted/60"

const collapsiblePanelClassName =
  "h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-200 ease-out-strong data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-[opacity] [&[hidden]:not([hidden='until-found'])]:hidden"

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
      <Skeleton className="h-28 w-full rounded-xl" />
      <Skeleton className="h-14 w-full rounded-xl" />
    </div>
  )
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function AgendaEventsCard({
  title,
  defaultOpen,
  events,
  emptyState,
  hasMore,
  isFetchingMore,
  onFetchMore,
  canUpdate,
  canDelete,
  restoringEventId,
  deletingEventId,
  onRestore,
  onDelete,
}: {
  title: string
  defaultOpen: boolean
  events: CalendarEvent[]
  emptyState: { icon: LucideIcon; title: string; description: string }
  hasMore: boolean
  isFetchingMore: boolean
  onFetchMore: () => void
  canUpdate: boolean
  canDelete: boolean
  restoringEventId: string | null
  deletingEventId: string | null
  onRestore: (eventId: string) => Promise<void>
  onDelete: (eventId: string) => Promise<void>
}) {
  const countLabel = formatEventCount(events.length)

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
              {countLabel}
            </span>
            <ChevronDownIcon
              aria-hidden
              className="size-4 text-muted-foreground transition-transform duration-200 ease-out-strong group-data-open/collapsible:rotate-180 motion-reduce:transition-none"
            />
          </CardAction>
        </CollapsibleTrigger>
        <CollapsibleContent className={collapsiblePanelClassName}>
          <CardContent className="gap-1 pt-3 pb-4">
            {events.length > 0 ? (
              <>
                <div className="flex flex-col">
                  {events.map((event) => (
                    <CustomerAgendaEvent
                      key={event.id}
                      event={event}
                      canUpdate={canUpdate}
                      canDelete={canDelete}
                      isRestoring={restoringEventId === event.id}
                      isDeleting={deletingEventId === event.id}
                      onRestore={onRestore}
                      onDelete={onDelete}
                    />
                  ))}
                </div>
                {hasMore ? (
                  <LoadMoreButton
                    isLoading={isFetchingMore}
                    onClick={onFetchMore}
                  />
                ) : null}
              </>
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
    permissions,
    errorPermissions,
    restoreMutation,
    deleteMutation,
  } = useCustomerAgenda(customerId, true)

  const isLoading = isLoadingUpcoming || isLoadingPast

  useEffect(() => {
    if (!errorPermissions) return

    toast.error(
      getErrorMessage(
        errorPermissions,
        "Não foi possível carregar as permissões"
      )
    )
  }, [errorPermissions])

  const hasUpcoming = upcoming.length > 0
  const hasPast = past.length > 0
  const bothFailed = Boolean(
    errorUpcoming && errorPast && !hasUpcoming && !hasPast
  )

  function handleRetry() {
    void refetchUpcoming()
    void refetchPast()
  }

  async function handleRestore(eventId: string) {
    try {
      await restoreMutation.mutateAsync(eventId)
      toast.success("Evento reativado")
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível reativar o evento"))
    }
  }

  async function handleDelete(eventId: string) {
    try {
      await deleteMutation.mutateAsync(eventId)
      toast.success("Evento excluído")
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível excluir o evento"))
      throw error
    }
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
        <Empty className="border">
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
      {errorUpcoming && !hasUpcoming ? (
        <Card>
          <CardHeader>
            <CardTitle>Próximos</CardTitle>
          </CardHeader>
          <CardContent>
            <SectionError onRetry={() => void refetchUpcoming()} />
          </CardContent>
        </Card>
      ) : (
        <AgendaEventsCard
          title="Próximos"
          defaultOpen={hasUpcoming}
          events={upcoming}
          emptyState={{
            icon: CalendarDaysIcon,
            title: "Nenhum agendamento à frente",
            description: "O que for marcado para as próximas datas cai aqui.",
          }}
          hasMore={hasMoreUpcoming}
          isFetchingMore={isFetchingMoreUpcoming}
          onFetchMore={() => void fetchMoreUpcoming()}
          canUpdate={permissions.canUpdate}
          canDelete={permissions.canDelete}
          restoringEventId={
            restoreMutation.isPending
              ? (restoreMutation.variables ?? null)
              : null
          }
          deletingEventId={
            deleteMutation.isPending ? (deleteMutation.variables ?? null) : null
          }
          onRestore={handleRestore}
          onDelete={handleDelete}
        />
      )}

      {errorPast && !hasPast ? (
        <Card>
          <CardHeader>
            <CardTitle>Anteriores</CardTitle>
          </CardHeader>
          <CardContent>
            <SectionError onRetry={() => void refetchPast()} />
          </CardContent>
        </Card>
      ) : (
        <AgendaEventsCard
          title="Anteriores"
          defaultOpen={!hasUpcoming}
          events={past}
          emptyState={{
            icon: CalendarCheck2Icon,
            title: "Nenhum agendamento anterior",
            description: "Os eventos que já passaram ficam guardados aqui.",
          }}
          hasMore={hasMorePast}
          isFetchingMore={isFetchingMorePast}
          onFetchMore={() => void fetchMorePast()}
          canUpdate={permissions.canUpdate}
          canDelete={permissions.canDelete}
          restoringEventId={
            restoreMutation.isPending
              ? (restoreMutation.variables ?? null)
              : null
          }
          deletingEventId={
            deleteMutation.isPending ? (deleteMutation.variables ?? null) : null
          }
          onRestore={handleRestore}
          onDelete={handleDelete}
        />
      )}
    </section>
  )
}

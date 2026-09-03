"use client"

import {
  formatHistoryDayLabel,
  groupHistoryByDay,
} from "@/lib/customers/history"
import { useCustomerHistory } from "@/hooks/use-customer-history"
import { useHistoryDateBounds } from "@/hooks/use-history-date-bounds"
import { HistoryIcon } from "lucide-react"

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

import { CustomerHistoryComposer } from "./customer-history-composer"
import { CustomerHistoryEntryItem } from "./customer-history-entry"

type CustomerHistoryPanelProps = {
  customerId: string
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}

function HistoryThreadSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-28" />
        <div className="flex gap-3">
          <Skeleton className="size-6 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-16 w-full" />
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-40" />
        <div className="flex gap-3">
          <Skeleton className="size-6 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12 w-5/6" />
          </div>
        </div>
      </div>
    </div>
  )
}

export function CustomerHistoryPanel({
  customerId,
  canCreate,
  canUpdate,
  canDelete,
}: CustomerHistoryPanelProps) {
  const {
    entries,
    isLoading,
    error,
    refetch,
    hasMore,
    isFetchingMore,
    fetchMore,
    createHistory,
    isCreating,
    updateHistory,
    deleteHistory,
  } = useCustomerHistory(customerId)
  const bounds = useHistoryDateBounds()

  const groups = groupHistoryByDay(entries)
  const isEmpty = !isLoading && !error && entries.length === 0

  return (
    <section
      role="tabpanel"
      id="customer-panel-history"
      aria-labelledby="customer-tab-history"
      className="flex flex-col gap-6"
    >
      {canCreate ? (
        <CustomerHistoryComposer
          customerId={customerId}
          bounds={bounds}
          onCreate={createHistory}
          isSubmitting={isCreating}
        />
      ) : null}

      {isLoading ? <HistoryThreadSkeleton /> : null}

      {error && entries.length === 0 && !isLoading ? (
        <ListErrorState
          title="Não foi possível carregar o histórico"
          onRetry={() => void refetch()}
        />
      ) : null}

      {error && entries.length > 0 ? (
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar mais registros.
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void refetch()}
          >
            Tentar de novo
          </Button>
        </div>
      ) : null}

      {isEmpty ? (
        <Empty className="border-0">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HistoryIcon />
            </EmptyMedia>
            <EmptyTitle>Nenhum registro ainda</EmptyTitle>
            <EmptyDescription>
              Anote acima o que aconteceu com este cliente e o registro fica
              guardado nesta linha do tempo.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}

      {groups.length > 0 ? (
        <div className="flex flex-col gap-6">
          {groups.map((group) => (
            <section key={group.occurredOn} className="flex flex-col gap-3">
              <h3 className="font-heading text-sm font-semibold tabular-nums">
                <time dateTime={group.occurredOn}>
                  {formatHistoryDayLabel(group.occurredOn)}
                </time>
              </h3>
              <ol className="flex flex-col">
                {group.entries.map((entry, index) => (
                  <CustomerHistoryEntryItem
                    key={entry.id}
                    customerId={customerId}
                    entry={entry}
                    isLast={index === group.entries.length - 1}
                    canUpdate={canUpdate}
                    canDelete={canDelete}
                    bounds={bounds}
                    onUpdate={updateHistory}
                    onDelete={deleteHistory}
                  />
                ))}
              </ol>
            </section>
          ))}
          {hasMore ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="self-start text-muted-foreground"
              disabled={isFetchingMore}
              onClick={() => void fetchMore()}
            >
              {isFetchingMore ? "Carregando..." : "Carregar mais"}
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

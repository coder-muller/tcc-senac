"use client"

import type { CSSProperties } from "react"
import { useParams } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { HistoryIcon } from "@hugeicons/core-free-icons"

import { useCustomer } from "@/hooks/use-customer"
import { useCustomerHistory } from "@/hooks/use-customer-history"
import { useHistoryDateBounds } from "@/hooks/use-history-date-bounds"
import {
  formatHistoryDayLabel,
  groupHistoryByDay,
} from "@/lib/customers/history"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"

import { CustomerHistoryComposer } from "./customer-history-composer"
import { CustomerHistoryEntryItem } from "./customer-history-entry"
import { CustomerSectionHeader } from "./customer-section-header"
import { ListCard } from "@/components/protected/list/list-card"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function formatEntryCount(count: number) {
  return count === 1 ? "1 registro" : `${count} registros`
}

function HistoryThreadSkeleton() {
  return (
    <div className="flex flex-col">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="flex gap-3 py-2.5 pr-3 pl-4">
          <Skeleton className="size-6 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton
              className={
                index === 1 ? "h-10 w-3/5 rounded-lg" : "h-10 w-4/5 rounded-lg"
              }
            />
          </div>
        </div>
      ))}
    </div>
  )
}

export function CustomerHistoryPage() {
  const { customerId } = useParams<{ customerId: string }>()
  const { permissions } = useCustomer(customerId)
  const canCreate = permissions?.canCreate ?? false
  const canUpdate = permissions?.canUpdate ?? false
  const canDelete = permissions?.canDelete ?? false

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
  const entryIndex = new Map(entries.map((entry, index) => [entry.id, index]))
  const isEmpty = !isLoading && !error && entries.length === 0

  return (
    <section aria-label="Histórico" className="flex flex-col gap-4">
      <div className="list-enter" style={enterStyle(1)}>
        <CustomerSectionHeader
          title="Histórico"
          summary={
            !isLoading && !error
              ? `${formatEntryCount(entries.length)}${hasMore ? " carregados" : ""}`
              : undefined
          }
        />
      </div>

      {canCreate ? (
        <div className="list-enter" style={enterStyle(2)}>
          <CustomerHistoryComposer
            customerId={customerId}
            bounds={bounds}
            onCreate={createHistory}
            isSubmitting={isCreating}
          />
        </div>
      ) : null}

      <div className="list-enter" style={enterStyle(3)}>
        <ListCard>
          {isLoading ? <HistoryThreadSkeleton /> : null}

          {error && entries.length === 0 && !isLoading ? (
            <ListErrorState
              title="Não foi possível carregar o histórico"
              onRetry={() => void refetch()}
            />
          ) : null}

          {isEmpty ? (
            <Empty className="border-0">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <HugeiconsIcon icon={HistoryIcon} strokeWidth={2} />
                </EmptyMedia>
                <EmptyTitle>Nenhum registro ainda</EmptyTitle>
                <EmptyDescription>
                  {canCreate
                    ? "Anote acima o que aconteceu com este cliente e o registro fica guardado nesta linha do tempo."
                    : "O que acontecer com este cliente fica registrado nesta linha do tempo."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : null}

          {groups.length > 0 ? (
            <div className="flex flex-col">
              {groups.map((group, groupIndex) => (
                <section key={group.occurredOn} className="relative pb-2">
                  {/* The rail runs behind the avatars, one per day. */}
                  <span
                    aria-hidden
                    className="absolute top-9 bottom-0 left-7 w-px bg-border"
                  />
                  {/* The day sticks under the app header while its entries scroll. */}
                  <h3 className="sticky top-14 z-20 flex h-9 items-center gap-3 bg-card/90 pr-4 pl-[1.4375rem] text-xs text-muted-foreground tabular-nums backdrop-blur-sm">
                    <span
                      aria-hidden
                      className={
                        groupIndex === 0
                          ? "size-2.5 rounded-full bg-brand ring-4 ring-brand/15"
                          : "size-2.5 rounded-full border-2 border-muted-foreground/40 bg-card"
                      }
                    />
                    <time
                      dateTime={group.occurredOn}
                      className="font-medium text-foreground"
                    >
                      {formatHistoryDayLabel(group.occurredOn)}
                    </time>
                    <span>{formatEntryCount(group.entries.length)}</span>
                  </h3>
                  <ol className="flex flex-col">
                    {group.entries.map((entry) => (
                      <CustomerHistoryEntryItem
                        key={entry.id}
                        index={entryIndex.get(entry.id) ?? 0}
                        customerId={customerId}
                        entry={entry}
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

              {error ? (
                <div className="flex items-center justify-between gap-2 border-t px-4 py-3">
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
              ) : hasMore ? (
                <div className="flex h-12 items-center border-t px-4">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="-ml-2 text-muted-foreground"
                    disabled={isFetchingMore}
                    onClick={() => void fetchMore()}
                  >
                    {isFetchingMore ? "Carregando..." : "Carregar mais"}
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </ListCard>
      </div>
    </section>
  )
}

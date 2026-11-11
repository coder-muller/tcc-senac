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
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { cn } from "@/lib/utils"
import type { CustomerHistoryEntry } from "@/server/customers/customer-history-schema"
import { Skeleton } from "@/components/ui/skeleton"

import { CustomerHistoryComposer } from "./customer-history-composer"
import { CustomerHistoryEntryItem } from "./customer-history-entry"
import { CustomerSectionHeader } from "./customer-section-header"
import { ListCard } from "@/components/protected/list/list-card"
import { ListLoadMore } from "@/components/protected/list/list-load-more"
import { useRowMotion } from "@/components/protected/list/use-row-motion"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function getEntryId(entry: CustomerHistoryEntry) {
  return entry.id
}

function formatEntryCount(count: number) {
  return count === 1 ? "1 registro" : `${count} registros`
}

function HistoryThreadSkeleton() {
  return (
    <div className="flex flex-col" aria-hidden>
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="py-2.5 pr-3 pl-4">
          <div className="flex gap-3">
            <Skeleton className="mt-0.5 size-6 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <div className="flex h-6 items-center gap-2">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3 w-9" />
              </div>
              <Skeleton
                className={cn(
                  "mt-0.5 h-10 rounded-lg rounded-tl-sm",
                  index % 2 === 1 ? "w-3/5" : "w-4/5"
                )}
              />
            </div>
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
    query,
    entries,
    isLoading,
    error,
    refetch,
    hasMore,
    refresh,
    createHistory,
    isCreating,
    updateHistory,
    deleteHistory,
  } = useCustomerHistory(customerId)
  const bounds = useHistoryDateBounds()
  const motion = useRowMotion(entries, getEntryId, customerId)

  const groups = groupHistoryByDay(motion.rows ?? entries)

  async function handleCreate(input: Parameters<typeof createHistory>[0]) {
    try {
      const entry = await createHistory(input)
      // Mark it before the refresh brings it in, so it expands into place.
      motion.enter([entry.id])
      return entry
    } finally {
      // Also on failure: the server may have committed before the error.
      refresh()
    }
  }

  async function handleDelete(id: string) {
    await deleteHistory(id)
    motion.exit([id])
    refresh()
  }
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
            onCreate={handleCreate}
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
                        motion={motion.motionOf(entry)}
                        customerId={customerId}
                        entry={entry}
                        canUpdate={canUpdate}
                        canDelete={canDelete}
                        bounds={bounds}
                        onUpdate={updateHistory}
                        onDelete={handleDelete}
                      />
                    ))}
                  </ol>
                </section>
              ))}

              <ListLoadMore query={query} />
            </div>
          ) : null}
        </ListCard>
      </div>
    </section>
  )
}

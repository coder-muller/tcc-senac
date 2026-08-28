"use client"

import { useEffect } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { XIcon } from "lucide-react"

import { useCustomerHistory } from "@/hooks/use-customer-history"
import { useCustomerOdontogramMarks } from "@/hooks/use-customer-odontogram"
import { useHistoryDateBounds } from "@/hooks/use-history-date-bounds"
import { useHotkey } from "@/hooks/use-hotkey"
import {
  formatHistoryDayLabel,
  groupHistoryByDay,
} from "@/lib/customers/history"
import {
  formatOdontogramTarget,
  parseFdiNumber,
  parseToothSurface,
} from "@/lib/odontogram"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"

import { CustomerHistoryComposer } from "./customer-history-composer"
import { CustomerHistoryEntryItem } from "./customer-history-entry"
import {
  OdontogramChart,
  type OdontogramChartSelection,
} from "./odontogram-chart"

type CustomerOdontogramPanelProps = {
  customerId: string
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}

function ChartSkeleton() {
  return (
    <div className="flex flex-col items-center gap-6 py-4">
      <Skeleton className="h-44 w-full max-w-3xl" />
      <Skeleton className="h-44 w-full max-w-3xl" />
    </div>
  )
}

export function CustomerOdontogramPanel({
  customerId,
  canCreate,
  canUpdate,
  canDelete,
}: CustomerOdontogramPanelProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const toothParam = parseFdiNumber(searchParams.get("tooth"))
  const faceParam = parseToothSurface(searchParams.get("face"))
  const selection: OdontogramChartSelection | null = toothParam
    ? { toothFdi: toothParam, surface: faceParam }
    : null

  const { marksByTooth, isLoading, error, refetch } =
    useCustomerOdontogramMarks(customerId)
  const bounds = useHistoryDateBounds()
  const {
    entries,
    isLoading: isLoadingNotes,
    error: notesError,
    refetch: refetchNotes,
    hasMore,
    isFetchingMore,
    fetchMore,
    createHistory,
    isCreating,
    updateHistory,
    deleteHistory,
  } = useCustomerHistory(customerId, {
    toothFdi: toothParam ?? undefined,
    enabled: Boolean(toothParam),
  })

  const groups = groupHistoryByDay(entries)
  const isNotesEmpty =
    Boolean(toothParam) &&
    !isLoadingNotes &&
    !notesError &&
    entries.length === 0

  function setSelection(next: OdontogramChartSelection | null) {
    const params = new URLSearchParams(searchParams.toString())

    if (!next) {
      params.delete("tooth")
      params.delete("face")
    } else {
      params.set("tab", "odontogram")
      params.set("tooth", next.toothFdi)
      if (next.surface) {
        params.set("face", next.surface)
      } else {
        params.delete("face")
      }
    }

    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  useHotkey({
    key: "Escape",
    handler: () => setSelection(null),
    enabled: Boolean(selection),
  })

  useEffect(() => {
    if (toothParam && faceParam === null && searchParams.get("face")) {
      const params = new URLSearchParams(searchParams.toString())
      params.delete("face")
      const query = params.toString()
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      })
    }
  }, [faceParam, pathname, router, searchParams, toothParam])

  return (
    <section
      role="tabpanel"
      id="customer-panel-odontogram"
      aria-labelledby="customer-tab-odontogram"
      className="flex flex-col gap-8"
    >
      {isLoading ? <ChartSkeleton /> : null}

      {error && !isLoading ? (
        <ListErrorState
          title="Não foi possível carregar o odontograma"
          onRetry={() => void refetch()}
        />
      ) : null}

      {!isLoading && !error ? (
        <OdontogramChart
          marksByTooth={marksByTooth}
          selection={selection}
          onSelect={setSelection}
        />
      ) : null}

      {selection ? (
        <div className="flex flex-col gap-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-heading text-sm font-semibold">
                {formatOdontogramTarget(
                  selection.toothFdi,
                  selection.surface ? [selection.surface] : []
                )}
              </h3>
              <p className="text-xs text-muted-foreground">
                Anotações deste dente também aparecem no histórico.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Limpar seleção"
              onClick={() => setSelection(null)}
            >
              <XIcon />
            </Button>
          </div>

          {canCreate ? (
            <CustomerHistoryComposer
              customerId={customerId}
              bounds={bounds}
              onCreate={createHistory}
              isSubmitting={isCreating}
              toothFdi={selection.toothFdi}
              toothSurfaces={selection.surface ? [selection.surface] : []}
              placeholder="O que aconteceu neste dente?"
            />
          ) : null}

          {isLoadingNotes ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : null}

          {notesError && entries.length === 0 && !isLoadingNotes ? (
            <ListErrorState
              title="Não foi possível carregar as anotações"
              onRetry={() => void refetchNotes()}
            />
          ) : null}

          {isNotesEmpty ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma anotação neste dente.
            </p>
          ) : null}

          {groups.length > 0 ? (
            <div className="flex flex-col gap-6">
              {groups.map((group) => (
                <section key={group.occurredOn} className="flex flex-col gap-3">
                  <h4 className="font-heading text-sm font-semibold tabular-nums">
                    <time dateTime={group.occurredOn}>
                      {formatHistoryDayLabel(group.occurredOn)}
                    </time>
                  </h4>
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
        </div>
      ) : !isLoading && !error ? (
        <p className="text-sm text-muted-foreground">
          Selecione um dente ou uma face para anotar.
        </p>
      ) : null}
    </section>
  )
}

"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { toast } from "sonner"

import { useCustomer } from "@/hooks/use-customer"
import { useCustomerAgenda } from "@/hooks/use-customer-agenda"
import { useHotkey } from "@/hooks/use-hotkey"
import { useTransactionPermissions } from "@/hooks/use-transactions"
import {
  getSeriesFormDefaults,
  isEventCanceled,
  seriesFormSchema,
  startOfLocalDay,
  type CalendarEvent,
  type SeriesFormValues,
} from "@/lib/calendar"
import { CalendarSeriesDialog } from "@/components/protected/calendar/calendar-series-dialog"
import { buildSeriesInput } from "@/components/protected/calendar/series-submit"
import { useCalendarNow } from "@/components/protected/calendar/use-calendar-now"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { formatEventCount } from "@/lib/customers/agenda"
import { cn } from "@/lib/utils"
import type {
  CustomerAgendaFilter,
  CustomerAgendaSort,
} from "@/server/events/event-schema"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

import {
  CustomerAgendaNextUp,
  CustomerAgendaTimeline,
  CustomerAgendaTimelineSkeleton,
} from "./customer-agenda-timeline"
import { CustomerSectionHeader } from "./customer-section-header"
import { SelectPageButton } from "./list-select-page-button"
import { ListPagination } from "@/components/protected/list/list-pagination"
import { DeleteItemsDialog } from "@/components/protected/list/delete-items-dialog"
import { ListCard, ListNoResults } from "@/components/protected/list/list-card"
import {
  ListFilterMenu,
  type FilterOption,
} from "@/components/protected/list/list-filter-menu"
import { ListToolbar } from "@/components/protected/list/list-toolbar"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowUpRightIcon,
  Calendar03Icon,
  Layers01Icon,
} from "@hugeicons/core-free-icons"

const NO_BUSY_EVENTS: ReadonlySet<string> = new Set()

const filterOptions: FilterOption<CustomerAgendaFilter>[] = [
  { value: "all", label: "Todos" },
  { value: "upcoming", label: "Próximos" },
  { value: "past", label: "Anteriores" },
  { value: "canceled", label: "Cancelados" },
]

const filterSummaryLabels: Record<CustomerAgendaFilter, string> = {
  all: "no total",
  upcoming: "próximos",
  past: "anteriores",
  canceled: "cancelados",
}

const sortOptions: FilterOption<CustomerAgendaSort>[] = [
  { value: "date", label: "Próximos primeiro" },
  { value: "recent", label: "Mais recentes" },
  { value: "oldest", label: "Mais antigos" },
]

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function CustomerAgendaPage() {
  const { customerId } = useParams<{ customerId: string }>()

  const {
    events,
    total,
    limit,
    page,
    hasNextPage,
    hasPreviousPage,
    isLoading,
    isFetching,
    isPlaceholder,
    error,
    refetch,
    search,
    searchInput,
    setSearchInput,
    filter,
    sort,
    isFiltering,
    setFilter,
    setSort,
    setPage,
    clearFilters,
    permissions,
    errorPermissions,
    createSeriesMutation,
    restoreMutation,
    deleteMutation,
    deleteManyMutation,
  } = useCustomerAgenda(customerId)
  const { customer } = useCustomer(customerId)
  const { data: transactionPermissions } = useTransactionPermissions()
  const canCreateSeries =
    permissions.canCreate && permissions.sessionsEnabled && customer != null
  const [isSeriesDialogOpen, setIsSeriesDialogOpen] = useState(false)

  const seriesForm = useForm<SeriesFormValues>({
    resolver: zodResolver(seriesFormSchema),
    defaultValues: getSeriesFormDefaults(startOfLocalDay(new Date())),
  })

  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const openCreateSeries = useCallback(() => {
    if (!canCreateSeries || !customer) return

    seriesForm.reset(
      getSeriesFormDefaults(startOfLocalDay(new Date()), {
        id: customer.id,
        name: customer.name,
      })
    )
    setIsSeriesDialogOpen(true)
  }, [canCreateSeries, customer, seriesForm])

  useHotkey({
    key: "p",
    handler: openCreateSeries,
    enabled: canCreateSeries && !isSeriesDialogOpen && !isDeleteOpen,
  })

  async function handleSubmitSeries(data: SeriesFormValues) {
    const input = buildSeriesInput(data)

    if ("error" in input) {
      seriesForm.setError(input.path, { message: input.error })
      return
    }

    try {
      const result = await createSeriesMutation.mutateAsync(input.data)
      toast.success(
        result.count === 1
          ? "Pacote criado com 1 sessão"
          : `Pacote criado com ${result.count} sessões`
      )
      setIsSeriesDialogOpen(false)
    } catch (mutationError) {
      toast.error(
        getErrorMessage(mutationError, "Não foi possível criar o pacote")
      )
    }
  }

  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const now = useCalendarNow()

  // The rows on screen are the only ones the toolbar can count and the
  // dialog can name, so the selection lives on one page under one filter.
  const listKey = JSON.stringify([search, filter, sort, page])
  const [previousListKey, setPreviousListKey] = useState(listKey)

  if (listKey !== previousListKey) {
    setPreviousListKey(listKey)
    setRowSelection({})
  }
  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent[]>([])

  useEffect(() => {
    if (!errorPermissions) return

    toast.error(
      getErrorMessage(
        errorPermissions,
        "Não foi possível carregar as permissões"
      )
    )
  }, [errorPermissions])

  const { canUpdate, canDelete } = permissions

  const eventById = useMemo(
    () => new Map((events ?? []).map((event) => [event.id, event])),
    [events]
  )
  const selectedEvents = useMemo(
    () =>
      Object.keys(rowSelection).flatMap((id) => {
        const event = eventById.get(id)
        return event ? [event] : []
      }),
    [eventById, rowSelection]
  )

  const busyEventIds = useMemo(() => {
    const ids = new Set<string>()
    if (restoreMutation.isPending && restoreMutation.variables) {
      ids.add(restoreMutation.variables)
    }
    if (deleteMutation.isPending && deleteMutation.variables) {
      ids.add(deleteMutation.variables)
    }
    if (deleteManyMutation.isPending) {
      for (const id of deleteManyMutation.variables ?? []) ids.add(id)
    }
    return ids.size > 0 ? ids : NO_BUSY_EVENTS
  }, [
    deleteManyMutation.isPending,
    deleteManyMutation.variables,
    deleteMutation.isPending,
    deleteMutation.variables,
    restoreMutation.isPending,
    restoreMutation.variables,
  ])

  const handleRestore = useCallback(
    async (event: CalendarEvent) => {
      try {
        await restoreMutation.mutateAsync(event.id)
        toast.success("Evento reativado")
      } catch (mutationError) {
        toast.error(
          getErrorMessage(mutationError, "Não foi possível reativar o evento")
        )
      }
    },
    [restoreMutation]
  )

  const handleRequestDelete = useCallback((target: CalendarEvent[]) => {
    setDeleteTarget(target)
    setIsDeleteOpen(true)
  }, [])

  async function handleConfirmDelete() {
    const ids = deleteTarget.map((event) => event.id)

    try {
      if (ids.length === 1) {
        await deleteMutation.mutateAsync(ids[0]!)
      } else {
        await deleteManyMutation.mutateAsync(ids)
      }
      toast.success(
        ids.length === 1 ? "Evento excluído" : `${ids.length} eventos excluídos`
      )
      setIsDeleteOpen(false)
      setRowSelection({})
    } catch (mutationError) {
      toast.error(
        getErrorMessage(mutationError, "Não foi possível excluir os eventos")
      )
      // A batch stops at the first failure with the rows before it already
      // gone; the dialog would keep offering them, so start the selection over.
      if (ids.length > 1) {
        setIsDeleteOpen(false)
        setRowSelection({})
      }
    }
  }

  // "Próximos primeiro" reads like a calendar, future then past, so it is
  // the one order where a "now" line and a next-up card make sense.
  const runsFromNow = sort === "date" && filter === "all"
  const nextUp =
    now !== null &&
    sort === "date" &&
    (filter === "all" || filter === "upcoming") &&
    page === 1 &&
    !search
      ? (events?.find((event) => event.end > now && !isEventCanceled(event)) ??
        null)
      : null
  const isDeleting = deleteMutation.isPending || deleteManyMutation.isPending

  const emptyState =
    isFiltering || filter !== "all" ? (
      <ListNoResults
        search={search}
        description="Nenhum evento corresponde aos filtros."
        onClear={clearFilters}
      />
    ) : (
      <Empty className="border-0">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HugeiconsIcon icon={Calendar03Icon} strokeWidth={2} />
          </EmptyMedia>
          <EmptyTitle>Nenhum evento</EmptyTitle>
          <EmptyDescription>
            O que for marcado no calendário para este cliente aparece aqui.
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
                <HugeiconsIcon
                  icon={ArrowUpRightIcon}
                  strokeWidth={2}
                  data-icon="inline-end"
                />
              </Link>
            }
          />
        </EmptyContent>
      </Empty>
    )

  return (
    <>
      <section aria-label="Agenda" className="flex flex-col gap-4">
        <div className="list-enter" style={enterStyle(1)}>
          <CustomerSectionHeader
            title="Agenda"
            summary={
              !isLoading && !error
                ? `${formatEventCount(total)} ${filterSummaryLabels[filter]}`
                : undefined
            }
          >
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/calendar" />}
            >
              Abrir calendário
              <HugeiconsIcon
                icon={ArrowUpRightIcon}
                strokeWidth={2}
                data-icon="inline-end"
              />
            </Button>
            {canCreateSeries ? (
              <Button
                size="sm"
                onClick={openCreateSeries}
                aria-keyshortcuts="p"
              >
                <HugeiconsIcon
                  icon={Layers01Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
                Novo pacote
                <ShortcutKbd keys={["p"]} data-icon="inline-end" />
              </Button>
            ) : null}
          </CustomerSectionHeader>
        </div>

        {nextUp && now ? (
          <div className="list-enter" style={enterStyle(2)}>
            <CustomerAgendaNextUp event={nextUp} now={now} />
          </div>
        ) : null}

        <div className="list-enter" style={enterStyle(2)}>
          <ListToolbar
            search={searchInput}
            onSearchChange={setSearchInput}
            placeholder="Buscar evento"
            searchLabel="Buscar evento por título ou descrição"
            selectedCount={selectedEvents.length}
            selectionLabel="Ações para os eventos selecionados"
            onDeleteSelected={() => handleRequestDelete(selectedEvents)}
            onClearSelection={() => setRowSelection({})}
            selectionActions={
              canDelete && events ? (
                <SelectPageButton
                  selectedCount={selectedEvents.length}
                  eligibleCount={events.length}
                  onSelectPage={() =>
                    setRowSelection(
                      Object.fromEntries(
                        events.map((event) => [event.id, true])
                      )
                    )
                  }
                />
              ) : null
            }
            hotkeysEnabled={!isDeleteOpen && !isSeriesDialogOpen}
          >
            <ListFilterMenu
              isFiltering={filter !== "all"}
              groups={[
                {
                  label: "Mostrar",
                  value: filter,
                  options: filterOptions,
                  onChange: (value) => setFilter(value as CustomerAgendaFilter),
                },
                {
                  label: "Ordenar por",
                  value: sort,
                  options: sortOptions,
                  onChange: (value) => setSort(value as CustomerAgendaSort),
                },
              ]}
            />
          </ListToolbar>
        </div>

        <div className="list-enter" style={enterStyle(3)}>
          {error && !events ? (
            <ListCard>
              <ListErrorState
                title="Não foi possível carregar a agenda"
                onRetry={refetch}
              />
            </ListCard>
          ) : (
            <ListCard
              className={cn(
                "transition-opacity duration-150 ease-out",
                isFetching && !isLoading && "opacity-70"
              )}
            >
              {isLoading ? (
                <CustomerAgendaTimelineSkeleton />
              ) : events && events.length > 0 ? (
                <CustomerAgendaTimeline
                  events={events}
                  now={now}
                  showNowLine={runsFromNow}
                  isFirstPage={!hasPreviousPage}
                  isLastPage={!hasNextPage}
                  selection={rowSelection}
                  onSelectionChange={(id, selected) =>
                    setRowSelection((current) => {
                      const next = { ...current }
                      if (selected) next[id] = true
                      else delete next[id]
                      return next
                    })
                  }
                  canUpdate={canUpdate}
                  canDelete={canDelete}
                  busyEventIds={busyEventIds}
                  onRestore={(event) => void handleRestore(event)}
                  onDelete={handleRequestDelete}
                />
              ) : (
                emptyState
              )}

              {events ? (
                <ListPagination
                  page={page}
                  limit={limit}
                  total={total}
                  onPageChange={setPage}
                  hasPreviousPage={hasPreviousPage}
                  hasNextPage={hasNextPage}
                  isPlaceholder={isPlaceholder}
                  itemLabel="eventos"
                />
              ) : null}
            </ListCard>
          )}
        </div>
      </section>

      <DeleteItemsDialog
        items={deleteTarget.map((event) => ({
          id: event.id,
          title: event.title,
          subtitle: format(event.start, "d 'de' MMMM 'de' yyyy", {
            locale: ptBR,
          }),
        }))}
        noun={["evento", "eventos"]}
        description={
          deleteTarget.length === 1
            ? "O evento e os pagamentos ligados a ele serão removidos de forma permanente."
            : "Os eventos e os pagamentos ligados a eles serão removidos de forma permanente."
        }
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onConfirm={() => void handleConfirmDelete()}
        isPending={isDeleting}
      />

      <CalendarSeriesDialog
        isOpen={isSeriesDialogOpen}
        onClose={() => setIsSeriesDialogOpen(false)}
        onSubmit={handleSubmitSeries}
        isSubmitting={
          seriesForm.formState.isSubmitting || createSeriesMutation.isPending
        }
        canPay={transactionPermissions?.canCreate ?? false}
        lockedCustomer
        form={seriesForm}
      />
    </>
  )
}

"use client"

import type { CSSProperties } from "react"
import { useCallback, useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import type { RowSelectionState } from "@tanstack/react-table"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { useHotkey } from "@/hooks/use-hotkey"
import { useTransactions } from "@/hooks/use-transactions"
import {
  formatBRL,
  parseBRLAmount,
  parseDateValue,
  toDateValue,
} from "@/lib/formatters"
import { maskBRL } from "@/lib/masks"
import { DeleteItemsDialog } from "@/components/protected/list/delete-items-dialog"
import { ListCard } from "@/components/protected/list/list-card"
import { ListLoadMore } from "@/components/protected/list/list-load-more"
import { useRowHighlight } from "@/components/protected/list/use-row-highlight"
import { useRowMotion } from "@/components/protected/list/use-row-motion"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import {
  DELETE_TRANSACTIONS_MAX,
  transactionTypeSchema,
  paymentMethodSchema,
  type TransactionListItem,
} from "@/server/transactions/transaction-schema"

import { FinancesErrorState } from "./error-state"
import { FinancesMonthSummary } from "./finances-month-summary"
import { FinancesTable } from "./finances-table"
import { FinancesToolbar, type TransactionTypeFilter } from "./finances-toolbar"
import { FinancesSummarySkeleton } from "./loading-state"
import { FinancesLockedState } from "./locked-state"
import { formatTransactionDate } from "./transaction-format"
import { TRANSACTION_TYPE_LABEL } from "./transaction-labels"
import {
  TransactionsDialog,
  type TransactionFormValues,
} from "./transactions-dialog"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  Wallet01Icon,
  FilterRemoveIcon,
} from "@hugeicons/core-free-icons"

const getTransactionId = (transaction: TransactionListItem) => transaction.id

const NO_BUSY_TRANSACTIONS: ReadonlySet<string> = new Set()

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

const financesFormSchema = z.object({
  type: transactionTypeSchema,
  description: z
    .string()
    .trim()
    .min(1, "Informe a descrição")
    .max(200, "A descrição deve ter no máximo 200 caracteres"),
  occurredOn: z
    .string()
    .regex(dateOnlyPattern, "Data inválida")
    .refine((value) => parseDateValue(value) !== null, "Data inválida"),
  amount: z.string().trim().min(1, "Informe o valor"),
  category: z
    .object({
      id: z.uuid(),
      name: z.string(),
    })
    .nullable(),
  paymentMethod: paymentMethodSchema.nullable(),
})

function emptyFormValues(from?: string, to?: string): TransactionFormValues {
  const today = toDateValue(new Date())
  const occurredOn = from && to && (today < from || today > to) ? to : today

  return {
    type: "EXPENSE",
    description: "",
    occurredOn,
    amount: "",
    category: null,
    paymentMethod: null,
  }
}

export function FinancesPage() {
  const {
    transactions,
    transactionsQuery,
    isLoadingTransactions,
    isFetchingTransactions,
    errorTransactions,
    refetchTransactions,
    summary,
    isLoadingSummary,
    errorSummary,
    refetchSummary,
    permissions,
    isLoadingPermissions,
    errorPermissions,
    refetchPermissions,
    createTransactionMutation,
    updateTransactionMutation,
    deleteTransactionsMutation,
    handleSearchChange,
    handleTypeChange,
    handleSortChange,
    handlePeriodChange,
    search,
    searchInput,
    type,
    sort,
    from,
    to,
  } = useTransactions()

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(financesFormSchema),
    defaultValues: emptyFormValues(from, to),
  })

  const canRead = permissions?.canRead ?? false
  const canCreate = permissions?.canCreate ?? false
  const canUpdate = permissions?.canUpdate ?? false
  const canDelete = permissions?.canDelete ?? false

  const [selectedTransaction, setSelectedTransaction] =
    useState<TransactionListItem | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  // Targets outlive their dialog so the content holds while it fades out.
  const [deleteTarget, setDeleteTarget] = useState<TransactionListItem[]>([])
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  // Selection survives scrolling but not a new search, filter, sort or
  // period: those change which rows the selection was about.
  const filtersKey = JSON.stringify([search, type, sort, from, to])
  const [previousFiltersKey, setPreviousFiltersKey] = useState(filtersKey)

  if (filtersKey !== previousFiltersKey) {
    setPreviousFiltersKey(filtersKey)
    setRowSelection({})
  }

  // Selected rows may live on pages no longer on screen; remember every
  // transaction seen so the dialog can still name them.
  const [transactionsById, setTransactionsById] = useState<
    ReadonlyMap<string, TransactionListItem>
  >(() => new Map())

  const unseenTransactions =
    transactions?.filter(
      (transaction) => transactionsById.get(transaction.id) !== transaction
    ) ?? []

  if (unseenTransactions.length > 0) {
    const next = new Map(transactionsById)

    for (const transaction of unseenTransactions) {
      next.set(transaction.id, transaction)
    }

    setTransactionsById(next)
  }

  const selectedTransactions = useMemo(
    () =>
      Object.keys(rowSelection)
        .filter((id) => rowSelection[id])
        .map((id) => transactionsById.get(id))
        .filter((transaction) => transaction !== undefined),
    [rowSelection, transactionsById]
  )

  const busyTransactionIds = useMemo<ReadonlySet<string>>(() => {
    if (
      deleteTransactionsMutation.isPending &&
      deleteTransactionsMutation.variables
    ) {
      return new Set(deleteTransactionsMutation.variables)
    }

    return NO_BUSY_TRANSACTIONS
  }, [
    deleteTransactionsMutation.isPending,
    deleteTransactionsMutation.variables,
  ])

  // One motion for both trees (table and phone list) so they collapse together.
  const motion = useRowMotion(transactions, getTransactionId, filtersKey)
  const { highlight, onOpenChangeComplete, rowClassName } = useRowHighlight(
    transactions,
    getTransactionId,
    filtersKey,
    isDialogOpen,
    motion.enter
  )

  const handleOpenCreateDialog = useCallback(() => {
    setSelectedTransaction(null)
    form.reset(emptyFormValues(from, to))
    setIsDialogOpen(true)
  }, [form, from, to])

  const handleOpenEditDialog = useCallback(
    (transaction: TransactionListItem) => {
      setSelectedTransaction(transaction)
      form.reset({
        type: transaction.type,
        description: transaction.description,
        occurredOn: transaction.occurredOn,
        amount: maskBRL(transaction.amount),
        category:
          transaction.categoryId && transaction.categoryName
            ? { id: transaction.categoryId, name: transaction.categoryName }
            : null,
        paymentMethod: transaction.paymentMethod,
      })
      setIsDialogOpen(true)
    },
    [form]
  )

  const handleRequestDelete = useCallback((targets: TransactionListItem[]) => {
    if (targets.length > 0) {
      setDeleteTarget(targets)
      setIsDeleteOpen(true)
    }
  }, [])

  const isOverlayOpen = isDialogOpen || isDeleteOpen

  useHotkey({
    key: "n",
    handler: handleOpenCreateDialog,
    enabled: canCreate && !isOverlayOpen,
  })

  function resetDialog() {
    setSelectedTransaction(null)
    setIsDialogOpen(false)
    form.reset(emptyFormValues(from, to))
  }

  async function handleSubmitTransaction(data: TransactionFormValues) {
    const amount = parseBRLAmount(data.amount)

    if (!amount || amount === "0.00") {
      form.setError("amount", { message: "O valor deve ser maior que zero" })
      return
    }

    try {
      if (selectedTransaction) {
        await updateTransactionMutation.mutateAsync({
          id: selectedTransaction.id,
          type: data.type,
          description: data.description,
          occurredOn: data.occurredOn,
          amount,
          categoryId: data.category?.id ?? null,
          paymentMethod: data.paymentMethod,
        })
        toast.success("Transação atualizada")
      } else {
        const created = await createTransactionMutation.mutateAsync({
          type: data.type,
          description: data.description,
          occurredOn: data.occurredOn,
          amount,
          categoryId: data.category?.id ?? null,
          paymentMethod: data.paymentMethod,
        })
        toast.success("Transação criada")
        highlight(created.id)
      }
      resetDialog()
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          selectedTransaction
            ? "Não foi possível atualizar a transação"
            : "Não foi possível criar a transação"
        )
      )
    }
  }

  function handleConfirmDelete() {
    const count = deleteTarget.length

    if (count === 0) {
      return
    }

    const ids = deleteTarget.map((transaction) => transaction.id)

    deleteTransactionsMutation.mutate(ids, {
      onSuccess: () => {
        motion.exit(ids)
        setIsDeleteOpen(false)
        setRowSelection({})
        toast.success(
          count === 1
            ? "Transação excluída"
            : `${count} transações foram excluídas`
        )
      },
      onError: (error) => {
        toast.error(
          getErrorMessage(error, "Não foi possível excluir as transações")
        )
      },
    })
  }

  function handleClearFilters() {
    handleSearchChange("")
    handleTypeChange(undefined)
  }

  const isSubmitting =
    form.formState.isSubmitting ||
    createTransactionMutation.isPending ||
    updateTransactionMutation.isPending

  const typeFilter: TransactionTypeFilter = type ?? "ALL"
  const isFiltering = search !== "" || type !== undefined

  const header = (
    <div
      className="flex list-enter flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      style={enterStyle(1)}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
          Finanças
        </h1>
        <p className="text-sm text-pretty text-muted-foreground">
          Acompanhe receitas e despesas da empresa.
        </p>
      </div>
      {canCreate ? (
        <Button
          onClick={handleOpenCreateDialog}
          aria-keyshortcuts="n"
          className="w-full shrink-0 sm:w-auto"
        >
          <HugeiconsIcon
            icon={Add01Icon}
            strokeWidth={2}
            data-icon="inline-start"
          />
          Nova transação
          <ShortcutKbd keys={["n"]} data-icon="inline-end" />
        </Button>
      ) : null}
    </div>
  )

  if (errorPermissions) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <div className="list-enter" style={enterStyle(2)}>
          <FinancesErrorState
            title="Não foi possível carregar as permissões"
            onRetry={() => void refetchPermissions()}
          />
        </div>
      </div>
    )
  }

  if (!isLoadingPermissions && !canRead) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <div className="list-enter" style={enterStyle(2)}>
          <FinancesLockedState />
        </div>
      </div>
    )
  }

  const emptyState = (
    <Empty className="border-0 py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {isFiltering ? (
            <HugeiconsIcon icon={FilterRemoveIcon} strokeWidth={2} />
          ) : (
            <HugeiconsIcon icon={Wallet01Icon} strokeWidth={2} />
          )}
        </EmptyMedia>
        <EmptyTitle className="text-base">
          {isFiltering
            ? "Nenhuma transação encontrada"
            : "Nenhuma transação neste período"}
        </EmptyTitle>
        <EmptyDescription>
          {isFiltering
            ? "Nenhuma transação corresponde à busca ou ao filtro aplicado."
            : "Não há receitas ou despesas no intervalo selecionado."}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        {isFiltering ? (
          <Button variant="outline" size="sm" onClick={handleClearFilters}>
            Limpar filtros
          </Button>
        ) : canCreate ? (
          <Button variant="outline" size="sm" onClick={handleOpenCreateDialog}>
            <HugeiconsIcon
              icon={Add01Icon}
              strokeWidth={2}
              data-icon="inline-start"
            />
            Nova transação
          </Button>
        ) : null}
      </EmptyContent>
    </Empty>
  )

  return (
    <>
      <div className="flex flex-col gap-6">
        {header}

        <div className="list-enter" style={enterStyle(2)}>
          {isLoadingPermissions ? (
            <FinancesSummarySkeleton />
          ) : errorSummary ? (
            <Alert>
              <AlertTitle>
                Não foi possível carregar o resumo do período
              </AlertTitle>
              <AlertDescription className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void refetchSummary()}
                >
                  Recarregar
                </Button>
              </AlertDescription>
            </Alert>
          ) : (
            <FinancesMonthSummary
              from={from}
              to={to}
              onPeriodChange={handlePeriodChange}
              summary={summary}
              isLoading={isLoadingSummary}
            />
          )}
        </div>

        <p role="status" className="sr-only">
          {isFetchingTransactions &&
          transactions &&
          !transactionsQuery.isFetchingNextPage
            ? "Atualizando transações…"
            : ""}
        </p>

        <div className="flex flex-col gap-4">
          <div className="list-enter" style={enterStyle(3)}>
            <FinancesToolbar
              search={searchInput}
              onSearchChange={handleSearchChange}
              type={typeFilter}
              sort={sort}
              onTypeChange={(value) =>
                handleTypeChange(value === "ALL" ? undefined : value)
              }
              onSortChange={handleSortChange}
              selectedCount={selectedTransactions.length}
              onDeleteSelected={() => handleRequestDelete(selectedTransactions)}
              onClearSelection={() => setRowSelection({})}
              hotkeysEnabled={!isOverlayOpen}
            />
          </div>

          <div className="list-enter" style={enterStyle(4)}>
            {errorTransactions && !transactions ? (
              <FinancesErrorState onRetry={() => void refetchTransactions()} />
            ) : (
              <ListCard>
                <FinancesTable
                  transactions={motion.rows}
                  isLoading={isLoadingPermissions || isLoadingTransactions}
                  // Loading the next page must not dim the rows on screen.
                  isFetching={
                    isFetchingTransactions &&
                    !transactionsQuery.isFetchingNextPage
                  }
                  sort={sort}
                  canUpdate={canUpdate}
                  canDelete={canDelete}
                  busyTransactionIds={busyTransactionIds}
                  rowSelection={rowSelection}
                  onRowSelectionChange={setRowSelection}
                  onEdit={handleOpenEditDialog}
                  onDelete={handleRequestDelete}
                  emptyState={emptyState}
                  motion={motion}
                  rowClassName={rowClassName}
                  footer={<ListLoadMore query={transactionsQuery} />}
                />
              </ListCard>
            )}
          </div>
        </div>
      </div>

      <TransactionsDialog
        isOpen={isDialogOpen}
        onClose={resetDialog}
        onSubmit={handleSubmitTransaction}
        isSubmitting={isSubmitting}
        selectedTransaction={selectedTransaction}
        form={form}
        onOpenChangeComplete={onOpenChangeComplete}
      />

      <DeleteItemsDialog
        items={deleteTarget.map((transaction) => ({
          id: transaction.id,
          title: transaction.description,
          subtitle: `${TRANSACTION_TYPE_LABEL[transaction.type]} · ${formatBRL(transaction.amount)} · ${formatTransactionDate(transaction.occurredOn)}`,
        }))}
        noun={["transação", "transações"]}
        description="Essa ação remove as transações de forma permanente."
        maxItems={DELETE_TRANSACTIONS_MAX}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onConfirm={handleConfirmDelete}
        isPending={deleteTransactionsMutation.isPending}
      />
    </>
  )
}

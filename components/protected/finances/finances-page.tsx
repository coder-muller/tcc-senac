"use client"

import { useCallback, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { PlusIcon, SearchIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { useHotkey } from "@/hooks/use-hotkey"
import { useTransactions } from "@/hooks/use-transactions"
import type { Transaction } from "@/lib/db/schema"
import { parseBRLAmount, parseDateValue, toDateValue } from "@/lib/formatters"
import { maskBRL } from "@/lib/masks"
import { cn } from "@/lib/utils"
import { CustomersPagination } from "@/components/protected/customers/customers-pagination"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { transactionTypeSchema } from "@/server/transactions/transaction-schema"

import { FinancesEmptyState } from "./empty-state"
import { FinancesErrorState } from "./error-state"
import { FinancesMonthSummary } from "./finances-month-summary"
import { FinancesTable } from "./finances-table"
import { FinancesLoadingState, FinancesSummarySkeleton } from "./loading-state"
import { FinancesLockedState } from "./locked-state"
import { FinancesNoResultState } from "./no-result-state"
import { TRANSACTION_TYPE_LABEL } from "./transaction-labels"
import {
  TransactionsDialog,
  type TransactionFormValues,
} from "./transactions-dialog"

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
})

function emptyFormValues(): TransactionFormValues {
  return {
    type: "INCOME",
    description: "",
    occurredOn: toDateValue(new Date()),
    amount: "",
  }
}

export function FinancesPage() {
  const [deletingTransactionId, setDeletingTransactionId] = useState<
    string | null
  >(null)
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const {
    transactions,
    isLoadingTransactions,
    isFetchingTransactions,
    errorTransactions,
    refetchTransactions,
    summary,
    isLoadingSummary,
    errorSummary,
    refetchSummary,
    month,
    permissions,
    isLoadingPermissions,
    errorPermissions,
    refetchPermissions,
    createTransactionMutation,
    updateTransactionMutation,
    deleteTransactionMutation,
    handlePageChange,
    handleSearchChange,
    handleTypeChange,
    hasTransactions,
    hasNextPage,
    hasPreviousPage,
    page,
    limit,
    search,
    searchInput,
    type,
  } = useTransactions()

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(financesFormSchema),
    defaultValues: emptyFormValues(),
  })

  const canRead = permissions?.canRead ?? false
  const canCreate = permissions?.canCreate ?? false
  const canUpdate = permissions?.canUpdate ?? false
  const canDelete = permissions?.canDelete ?? false
  const hasFilters = Boolean(search) || Boolean(type)

  const handleOpenCreateDialog = useCallback(() => {
    setSelectedTransaction(null)
    form.reset(emptyFormValues())
    setIsDialogOpen(true)
  }, [form])

  const handleFocusSearch = useCallback(() => {
    const input = searchInputRef.current

    if (!input) {
      return
    }

    input.focus()
    input.select()
  }, [])

  useHotkey({
    key: "/",
    handler: handleFocusSearch,
    enabled: canRead && !isDialogOpen,
  })

  useHotkey({
    key: "n",
    handler: handleOpenCreateDialog,
    enabled: canCreate && !isDialogOpen,
  })

  function handleOpenEditDialog(transaction: Transaction) {
    setSelectedTransaction(transaction)
    form.reset({
      type: transaction.type,
      description: transaction.description,
      occurredOn: transaction.occurredOn,
      amount: maskBRL(transaction.amount),
    })
    setIsDialogOpen(true)
  }

  function resetDialog() {
    setSelectedTransaction(null)
    setIsDialogOpen(false)
    form.reset(emptyFormValues())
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
        })
        toast.success("Transação atualizada")
      } else {
        await createTransactionMutation.mutateAsync({
          type: data.type,
          description: data.description,
          occurredOn: data.occurredOn,
          amount,
        })
        toast.success("Transação criada")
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

  async function handleDeleteTransaction(transactionId: string) {
    setDeletingTransactionId(transactionId)

    try {
      await deleteTransactionMutation.mutateAsync(transactionId)
      toast.success("Transação excluída")
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Não foi possível excluir a transação")
      )
      throw error
    } finally {
      setDeletingTransactionId(null)
    }
  }

  function handleClearFilters() {
    handleSearchChange("")
    handleTypeChange(undefined)
  }

  const isSubmitting =
    form.formState.isSubmitting ||
    createTransactionMutation.isPending ||
    updateTransactionMutation.isPending

  const header = (
    <div className="flex flex-col gap-1">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">
        Finanças
      </h1>
      <p className="text-sm text-muted-foreground">
        Acompanhe receitas e despesas da organização.
      </p>
    </div>
  )

  if (isLoadingPermissions) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <FinancesSummarySkeleton />
        <FinancesLoadingState />
      </div>
    )
  }

  if (errorPermissions) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <FinancesErrorState
          title="Não foi possível carregar as permissões"
          onRetry={() => void refetchPermissions()}
        />
      </div>
    )
  }

  if (!canRead) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <FinancesLockedState />
      </div>
    )
  }

  const content = (() => {
    if (isLoadingTransactions) {
      return <FinancesLoadingState />
    }

    if (errorTransactions) {
      return <FinancesErrorState onRetry={() => void refetchTransactions()} />
    }

    if (!hasTransactions && hasFilters) {
      return (
        <FinancesNoResultState
          search={search}
          hasTypeFilter={Boolean(type)}
          onClearFilters={handleClearFilters}
        />
      )
    }

    if (!hasTransactions) {
      return (
        <FinancesEmptyState
          onCreate={handleOpenCreateDialog}
          canCreate={canCreate}
        />
      )
    }

    return (
      <div
        className={cn(
          "overflow-hidden rounded-lg border",
          isFetchingTransactions && "animate-pulse"
        )}
      >
        <FinancesTable
          transactions={transactions?.data ?? []}
          canUpdate={canUpdate}
          canDelete={canDelete}
          onEdit={handleOpenEditDialog}
          onDelete={handleDeleteTransaction}
          deletingTransactionId={deletingTransactionId}
        />

        <CustomersPagination
          page={page}
          limit={limit}
          total={transactions?.total || 0}
          onPageChange={handlePageChange}
          hasPreviousPage={hasPreviousPage}
          hasNextPage={hasNextPage}
          itemLabel="transações"
        />
      </div>
    )
  })()

  return (
    <>
      <div className="flex flex-col gap-6">
        {header}

        {errorSummary ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Não foi possível carregar o resumo do mês.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refetchSummary()}
            >
              Recarregar
            </Button>
          </div>
        ) : (
          <FinancesMonthSummary
            month={month}
            summary={summary}
            isLoading={isLoadingSummary}
          />
        )}

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <InputGroup className="w-full max-w-sm">
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                ref={searchInputRef}
                placeholder="Buscar descrição"
                value={searchInput}
                onChange={(event) => handleSearchChange(event.target.value)}
                aria-label="Buscar transação"
                aria-keyshortcuts="/"
              />
              <InputGroupAddon align="inline-end" className="hidden md:flex">
                <ShortcutKbd keys={["/"]} grouped={false} />
              </InputGroupAddon>
            </InputGroup>
            <ToggleGroup
              value={[type ?? "ALL"]}
              variant="outline"
              size="sm"
              spacing={0}
              aria-label="Filtrar por tipo"
              onValueChange={(next) => {
                const selected = next[0]
                if (selected === "INCOME" || selected === "EXPENSE") {
                  handleTypeChange(selected)
                  return
                }
                if (selected === "ALL") {
                  handleTypeChange(undefined)
                }
              }}
            >
              <ToggleGroupItem value="ALL" className="px-3">
                Todas
              </ToggleGroupItem>
              <ToggleGroupItem value="INCOME" className="px-3">
                {TRANSACTION_TYPE_LABEL.INCOME}
              </ToggleGroupItem>
              <ToggleGroupItem value="EXPENSE" className="px-3">
                {TRANSACTION_TYPE_LABEL.EXPENSE}
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          {canCreate ? (
            <Button onClick={handleOpenCreateDialog} aria-keyshortcuts="n">
              <PlusIcon data-icon="inline-start" />
              Nova transação
              <ShortcutKbd keys={["n"]} data-icon="inline-end" />
            </Button>
          ) : null}
        </div>

        {content}
      </div>

      <TransactionsDialog
        isOpen={isDialogOpen}
        onClose={resetDialog}
        onSubmit={handleSubmitTransaction}
        isSubmitting={isSubmitting}
        selectedTransaction={selectedTransaction}
        form={form}
      />
    </>
  )
}

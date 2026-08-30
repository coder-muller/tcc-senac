"use client"

import type { CSSProperties } from "react"
import { useCallback, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { PlusIcon, SearchIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { useHotkey } from "@/hooks/use-hotkey"
import { useTransactions } from "@/hooks/use-transactions"
import { hrefWithPeriod } from "@/lib/finances/period"
import { parseBRLAmount, parseDateValue, toDateValue } from "@/lib/formatters"
import { maskBRL } from "@/lib/masks"
import { cn } from "@/lib/utils"
import { CustomersPagination } from "@/components/protected/customers/customers-pagination"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  transactionTypeSchema,
  paymentMethodSchema,
  type TransactionListItem,
} from "@/server/transactions/transaction-schema"

import { FinancesEmptyState } from "./empty-state"
import { FinancesErrorState } from "./error-state"
import { FinancesMonthSummary } from "./finances-month-summary"
import { FinancesReportsButton } from "./finances-reports-button"
import { FinancesTable } from "./finances-table"
import { FinancesLoadingState, FinancesSummarySkeleton } from "./loading-state"
import { FinancesLockedState } from "./locked-state"
import { FinancesNoResultState } from "./no-result-state"
import { TRANSACTION_TYPE_LABEL } from "./transaction-labels"
import {
  TransactionsDialog,
  type TransactionFormValues,
} from "./transactions-dialog"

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
  const router = useRouter()
  const [deletingTransactionId, setDeletingTransactionId] = useState<
    string | null
  >(null)
  const [selectedTransaction, setSelectedTransaction] =
    useState<TransactionListItem | null>(null)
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
    handlePeriodChange,
    hasTransactions,
    hasNextPage,
    hasPreviousPage,
    page,
    limit,
    search,
    searchInput,
    type,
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
  const hasFilters = Boolean(search) || Boolean(type)

  const handleOpenCreateDialog = useCallback(() => {
    setSelectedTransaction(null)
    form.reset(emptyFormValues(from, to))
    setIsDialogOpen(true)
  }, [form, from, to])

  const handleFocusSearch = useCallback(() => {
    const input = searchInputRef.current

    if (!input) {
      return
    }

    input.focus()
    input.select()
  }, [])

  const handleOpenReports = useCallback(() => {
    router.push(hrefWithPeriod("/reports", { from, to }))
  }, [from, router, to])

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

  useHotkey({
    key: "r",
    handler: handleOpenReports,
    enabled: canRead && !isDialogOpen,
  })

  function handleOpenEditDialog(transaction: TransactionListItem) {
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
  }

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
        await createTransactionMutation.mutateAsync({
          type: data.type,
          description: data.description,
          occurredOn: data.occurredOn,
          amount,
          categoryId: data.category?.id ?? null,
          paymentMethod: data.paymentMethod,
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

  const title = (
    <div className="flex min-w-0 flex-col gap-1">
      <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
        Finanças
      </h1>
      <p className="text-sm text-pretty text-muted-foreground">
        Acompanhe receitas e despesas da organização.
      </p>
    </div>
  )

  const header = (
    <div className="flex list-enter flex-col gap-1" style={enterStyle(1)}>
      {title}
    </div>
  )

  const createButton = canCreate ? (
    <Button
      onClick={handleOpenCreateDialog}
      aria-keyshortcuts="n"
      className="w-full shrink-0 lg:w-auto"
    >
      <PlusIcon data-icon="inline-start" />
      <span>Nova transação</span>
      <ShortcutKbd keys={["n"]} data-icon="inline-end" />
    </Button>
  ) : null

  if (isLoadingPermissions) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <div className="list-enter" style={enterStyle(2)}>
          <FinancesSummarySkeleton />
        </div>
        <div className="list-enter" style={enterStyle(3)}>
          <FinancesLoadingState />
        </div>
      </div>
    )
  }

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

  if (!canRead) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <div className="list-enter" style={enterStyle(2)}>
          <FinancesLockedState />
        </div>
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
        <div
          className="flex list-enter flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          style={enterStyle(1)}
        >
          {title}
          <FinancesReportsButton from={from} to={to} />
        </div>

        <div className="list-enter" style={enterStyle(2)}>
          {errorSummary ? (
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

        <div
          className="flex list-enter flex-col gap-3 lg:flex-row lg:items-center"
          style={enterStyle(3)}
        >
          <InputGroup className="w-full lg:max-w-sm">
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
            spacing={0}
            className="w-full lg:w-auto"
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
            <ToggleGroupItem value="ALL" className="flex-1 px-3 lg:flex-none">
              Todas
            </ToggleGroupItem>
            <ToggleGroupItem
              value="INCOME"
              className="flex-1 px-3 lg:flex-none"
            >
              {TRANSACTION_TYPE_LABEL.INCOME}
            </ToggleGroupItem>
            <ToggleGroupItem
              value="EXPENSE"
              className="flex-1 px-3 lg:flex-none"
            >
              {TRANSACTION_TYPE_LABEL.EXPENSE}
            </ToggleGroupItem>
          </ToggleGroup>
          {createButton ? (
            <div className="w-full lg:ml-auto lg:w-auto">{createButton}</div>
          ) : null}
        </div>

        <div className="list-enter" style={enterStyle(4)}>
          {content}
        </div>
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

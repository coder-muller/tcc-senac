"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from "react"
import { useParams } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { useCustomerPayments } from "@/hooks/use-customer-payments"
import { toDateValue } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import {
  installmentEditFormSchema,
  installmentPayFormSchema,
  installmentPayManyFormSchema,
  type InstallmentEditFormValues,
  type InstallmentPayFormValues,
  type InstallmentPayManyFormValues,
} from "@/lib/installments"
import { maskBRL, unmaskBRL } from "@/lib/masks"
import {
  customerPaymentFilterLabels,
  customerPaymentFilters,
  customerPaymentFormSchema,
  customerPaymentSortLabels,
  customerPaymentSorts,
  describePayment,
  type CustomerPayment,
  type CustomerPaymentFilter,
  type CustomerPaymentSort,
} from "@/lib/payments"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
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
import { useHotkey } from "@/hooks/use-hotkey"

import {
  CustomerPaymentBalanceBoard,
  CustomerPaymentBalanceBoardSkeleton,
  CustomerPaymentLedger,
  CustomerPaymentLedgerSkeleton,
} from "./customer-payment-ledger"
import {
  CustomerPaymentCreateDialog,
  type CustomerPaymentFormValues,
  type CustomerPaymentSubmit,
} from "./customer-payment-create-dialog"
import {
  CustomerPaymentEditDialog,
  CustomerPaymentPayDialog,
  CustomerPaymentPayManyDialog,
} from "./customer-payment-dialogs"
import {
  canPayPayment,
  canRemovePayment,
  type PaymentPermissions,
} from "./customer-payment-row-actions"
import { CustomerSectionHeader } from "./customer-section-header"
import { SelectPageButton } from "./list-select-page-button"
import { ListPagination } from "@/components/protected/list/list-pagination"
import { DeleteItemsDialog } from "@/components/protected/list/delete-items-dialog"
import { ListCard, ListNoResults } from "@/components/protected/list/list-card"
import { ListFilterMenu } from "@/components/protected/list/list-filter-menu"
import { ListToolbar } from "@/components/protected/list/list-toolbar"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  Cash01Icon,
  Invoice02Icon,
} from "@hugeicons/core-free-icons"

const NO_BUSY_PAYMENTS: ReadonlySet<string> = new Set()

const filterOptions = customerPaymentFilters.map((value) => ({
  value,
  label: customerPaymentFilterLabels[value],
}))

const sortOptions = customerPaymentSorts.map((value) => ({
  value,
  label: customerPaymentSortLabels[value],
}))

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function formatPaymentCount(count: number) {
  return count === 1 ? "1 pagamento" : `${count} pagamentos`
}

export function CustomerPaymentsPage() {
  const { customerId } = useParams<{ customerId: string }>()

  // Frozen at mount: "overdue" must mean overdue on the viewer's calendar day.
  const today = useMemo(() => toDateValue(new Date()), [])

  const {
    payments,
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
    totals,
    isLoadingTotals,
    permissions,
    isLoadingPermissions,
    errorPermissions,
    createMutation,
    payMutation,
    payManyMutation,
    unpayMutation,
    updateMutation,
    deleteMutation,
    deleteDirectMutation,
    deleteCustomerMutation,
    deleteManyMutation,
  } = useCustomerPayments(customerId, { today })

  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})

  // The rows on screen are the only ones the toolbar can count and the
  // dialog can name, so the selection lives on one page under one filter.
  const listKey = JSON.stringify([search, filter, sort, page])
  const [previousListKey, setPreviousListKey] = useState(listKey)

  if (listKey !== previousListKey) {
    setPreviousListKey(listKey)
    setRowSelection({})
  }
  const [isCreateOpen, setCreateOpen] = useState(false)
  const [payTarget, setPayTarget] = useState<CustomerPayment | null>(null)
  const [payManyTarget, setPayManyTarget] = useState<CustomerPayment[]>([])
  const [isPayManyOpen, setIsPayManyOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<CustomerPayment | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CustomerPayment[]>([])
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  const payForm = useForm<InstallmentPayFormValues>({
    resolver: zodResolver(installmentPayFormSchema),
    defaultValues: { occurredOn: "", amount: "", paymentMethod: null },
  })

  const payManyForm = useForm<InstallmentPayManyFormValues>({
    resolver: zodResolver(installmentPayManyFormSchema),
    defaultValues: { occurredOn: "", paymentMethod: null },
  })

  const createForm = useForm<CustomerPaymentFormValues>({
    resolver: zodResolver(customerPaymentFormSchema),
    defaultValues: {
      kind: "paid",
      description: "",
      date: today,
      amount: "",
      category: null,
      paymentMethod: null,
    },
  })

  const editForm = useForm<InstallmentEditFormValues>({
    resolver: zodResolver(installmentEditFormSchema),
    defaultValues: { dueDate: "", amount: "" },
  })

  useEffect(() => {
    if (!errorPermissions) return

    toast.error(
      getErrorMessage(
        errorPermissions,
        "Não foi possível carregar as permissões"
      )
    )
  }, [errorPermissions])

  const rowPermissions = useMemo<PaymentPermissions>(
    () => ({
      event: {
        canUpdate: permissions.canUpdate,
        canDelete: permissions.canDelete,
      },
      unlinked: {
        canUpdate: permissions.canUpdateUnlinked,
        canDelete: permissions.canDeleteUnlinked,
      },
    }),
    [
      permissions.canDelete,
      permissions.canDeleteUnlinked,
      permissions.canUpdate,
      permissions.canUpdateUnlinked,
    ]
  )
  const paymentById = useMemo(
    () => new Map((payments ?? []).map((payment) => [payment.id, payment])),
    [payments]
  )
  const selectedPayments = useMemo(
    () =>
      Object.keys(rowSelection).flatMap((id) => {
        const payment = paymentById.get(id)
        return payment ? [payment] : []
      }),
    [paymentById, rowSelection]
  )

  const payableSelected = useMemo(
    () =>
      selectedPayments.filter((payment) =>
        canPayPayment(payment, rowPermissions)
      ),
    [rowPermissions, selectedPayments]
  )
  const removableSelected = useMemo(
    () =>
      selectedPayments.filter((payment) =>
        canRemovePayment(payment, rowPermissions)
      ),
    [rowPermissions, selectedPayments]
  )

  const busyPaymentIds = useMemo(() => {
    const ids = new Set<string>()
    if (payMutation.isPending && payMutation.variables) {
      ids.add(payMutation.variables.id)
    }
    if (payManyMutation.isPending) {
      for (const id of payManyMutation.variables?.ids ?? []) {
        ids.add(id)
      }
    }
    if (unpayMutation.isPending && unpayMutation.variables) {
      ids.add(unpayMutation.variables)
    }
    if (updateMutation.isPending && updateMutation.variables) {
      ids.add(updateMutation.variables.id)
    }
    if (deleteMutation.isPending && deleteMutation.variables) {
      ids.add(deleteMutation.variables)
    }
    if (deleteDirectMutation.isPending && deleteDirectMutation.variables) {
      ids.add(deleteDirectMutation.variables.id)
    }
    if (deleteCustomerMutation.isPending && deleteCustomerMutation.variables) {
      ids.add(deleteCustomerMutation.variables)
    }
    if (deleteManyMutation.isPending) {
      for (const payment of deleteManyMutation.variables ?? []) {
        ids.add(payment.id)
      }
    }
    return ids.size > 0 ? ids : NO_BUSY_PAYMENTS
  }, [
    deleteCustomerMutation.isPending,
    deleteCustomerMutation.variables,
    deleteDirectMutation.isPending,
    deleteDirectMutation.variables,
    deleteManyMutation.isPending,
    deleteManyMutation.variables,
    deleteMutation.isPending,
    deleteMutation.variables,
    payMutation.isPending,
    payMutation.variables,
    payManyMutation.isPending,
    payManyMutation.variables,
    unpayMutation.isPending,
    unpayMutation.variables,
    updateMutation.isPending,
    updateMutation.variables,
  ])

  const handleOpenPay = useCallback(
    (payment: CustomerPayment) => {
      payForm.reset({
        occurredOn: today,
        amount: maskBRL(payment.amount),
        paymentMethod: null,
      })
      setPayTarget(payment)
    },
    [payForm, today]
  )

  const handleOpenEdit = useCallback(
    (payment: CustomerPayment) => {
      editForm.reset({
        dueDate: payment.dueDate ?? payment.sortDate,
        amount: maskBRL(payment.amount),
      })
      setEditTarget(payment)
    },
    [editForm]
  )

  const handleUnpay = useCallback(
    async (payment: CustomerPayment) => {
      try {
        await unpayMutation.mutateAsync(payment.id)
        toast.success("Pagamento desfeito")
      } catch (mutationError) {
        toast.error(
          getErrorMessage(
            mutationError,
            "Não foi possível desfazer o pagamento"
          )
        )
      }
    },
    [unpayMutation]
  )

  const handleRequestDelete = useCallback((target: CustomerPayment[]) => {
    setDeleteTarget(target)
    setIsDeleteOpen(true)
  }, [])

  const handleOpenPayMany = useCallback(
    (target: CustomerPayment[]) => {
      payManyForm.reset({ occurredOn: today, paymentMethod: null })
      setPayManyTarget(target)
      setIsPayManyOpen(true)
    },
    [payManyForm, today]
  )

  async function handleSubmitPayMany(data: InstallmentPayManyFormValues) {
    if (payManyTarget.length === 0) return

    try {
      const result = await payManyMutation.mutateAsync({
        ids: payManyTarget.map((payment) => payment.id),
        occurredOn: data.occurredOn,
        paymentMethod: data.paymentMethod,
      })
      toast.success(
        result.count === 1
          ? "Pagamento registrado"
          : `${result.count} pagamentos registrados`
      )
      setIsPayManyOpen(false)
      setRowSelection({})
    } catch (mutationError) {
      toast.error(
        getErrorMessage(
          mutationError,
          "Não foi possível registrar os pagamentos"
        )
      )
    }
  }

  async function handleSubmitPay(data: InstallmentPayFormValues) {
    if (!payTarget) return

    const amount = unmaskBRL(data.amount)

    if (!amount || amount === "0.00") {
      payForm.setError("amount", { message: "O valor deve ser maior que zero" })
      return
    }

    try {
      await payMutation.mutateAsync({
        id: payTarget.id,
        occurredOn: data.occurredOn,
        amount,
        paymentMethod: data.paymentMethod,
      })
      toast.success("Pagamento registrado")
      setPayTarget(null)
    } catch (mutationError) {
      toast.error(
        getErrorMessage(mutationError, "Não foi possível registrar o pagamento")
      )
    }
  }

  async function handleSubmitEdit(data: InstallmentEditFormValues) {
    if (!editTarget) return

    const amount = unmaskBRL(data.amount)

    if (!amount || amount === "0.00") {
      editForm.setError("amount", {
        message: "O valor deve ser maior que zero",
      })
      return
    }

    try {
      await updateMutation.mutateAsync({
        id: editTarget.id,
        dueDate: data.dueDate,
        amount,
      })
      toast.success("Pagamento atualizado")
      setEditTarget(null)
    } catch (mutationError) {
      toast.error(
        getErrorMessage(mutationError, "Não foi possível atualizar o pagamento")
      )
    }
  }

  const handleOpenCreate = useCallback(() => {
    createForm.reset({
      kind: "paid",
      description: "",
      date: today,
      amount: "",
      category: null,
      paymentMethod: null,
    })
    setCreateOpen(true)
  }, [createForm, today])

  const isOverlayOpen =
    isCreateOpen ||
    payTarget !== null ||
    editTarget !== null ||
    isDeleteOpen ||
    isPayManyOpen

  useHotkey({
    key: "n",
    handler: handleOpenCreate,
    enabled: permissions.canCreate && !isOverlayOpen,
  })

  async function handleSubmitCreate(data: CustomerPaymentSubmit) {
    const amount = unmaskBRL(data.amount)

    if (!amount || amount === "0.00") {
      createForm.setError("amount", {
        message: "O valor deve ser maior que zero",
      })
      return
    }

    const base = {
      customerId,
      description: data.description,
      categoryId: data.category?.id ?? null,
    }

    const input =
      data.kind === "paid"
        ? {
            ...base,
            kind: "paid" as const,
            occurredOn: data.date,
            amount,
            paymentMethod: data.paymentMethod,
          }
        : data.kind === "pending"
          ? { ...base, kind: "pending" as const, dueDate: data.date, amount }
          : {
              ...base,
              kind: "installments" as const,
              installments: data.installments.map((draft) => ({
                number: draft.number,
                dueDate: draft.dueDate,
                amount: draft.amount,
              })),
            }

    try {
      await createMutation.mutateAsync(input)
      toast.success("Pagamento registrado")
      setCreateOpen(false)
    } catch (mutationError) {
      toast.error(
        getErrorMessage(mutationError, "Não foi possível registrar o pagamento")
      )
    }
  }

  async function handleConfirmDelete() {
    const isSingleInstallment =
      deleteTarget.length === 1 && deleteTarget[0]!.source === "installment"

    try {
      if (deleteTarget.length === 1) {
        const payment = deleteTarget[0]!

        if (payment.source === "direct" && payment.eventId) {
          await deleteDirectMutation.mutateAsync({
            id: payment.id,
            eventId: payment.eventId,
          })
        } else if (payment.source === "direct") {
          await deleteCustomerMutation.mutateAsync(payment.id)
        } else {
          await deleteMutation.mutateAsync(payment.id)
        }
      } else {
        await deleteManyMutation.mutateAsync(deleteTarget)
      }

      toast.success(
        deleteTarget.length === 1
          ? isSingleInstallment
            ? "Parcela excluída"
            : "Pagamento excluído"
          : `${deleteTarget.length} pagamentos excluídos`
      )
      setIsDeleteOpen(false)
      setRowSelection({})
    } catch (mutationError) {
      toast.error(
        getErrorMessage(mutationError, "Não foi possível excluir os pagamentos")
      )
      // A batch stops at the first failure with the rows before it already
      // gone; the dialog would keep offering them, so start the selection over.
      if (deleteTarget.length > 1) {
        setIsDeleteOpen(false)
        setRowSelection({})
      }
    }
  }

  const isSelectable = useCallback(
    (payment: CustomerPayment) =>
      canRemovePayment(payment, rowPermissions) ||
      canPayPayment(payment, rowPermissions),
    [rowPermissions]
  )
  const selectablePayments = useMemo(
    () => (payments ?? []).filter(isSelectable),
    [isSelectable, payments]
  )

  const isDeleting =
    deleteMutation.isPending ||
    deleteDirectMutation.isPending ||
    deleteCustomerMutation.isPending ||
    deleteManyMutation.isPending

  // The board carries the money; the line under the title only counts.
  const summary =
    isLoading || error
      ? undefined
      : `${formatPaymentCount(total)} ${
          filter === "all"
            ? isFiltering
              ? "encontrados"
              : "no total"
            : customerPaymentFilterLabels[filter].toLowerCase()
        }`
  const hasAnyPayment =
    totals.overdue.count + totals.upcoming.count + totals.paid.count > 0

  const emptyState = isFiltering ? (
    <ListNoResults
      search={search}
      description="Nenhum pagamento corresponde aos filtros."
      onClear={clearFilters}
    />
  ) : (
    <Empty className="border-0">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <HugeiconsIcon icon={Invoice02Icon} strokeWidth={2} />
        </EmptyMedia>
        <EmptyTitle>Nenhum pagamento</EmptyTitle>
        <EmptyDescription>
          O que for cobrado nos eventos deste cliente, à vista ou parcelado,
          aparece aqui. Um pagamento sem evento pode ser lançado direto.
        </EmptyDescription>
      </EmptyHeader>
      {permissions.canCreate ? (
        <EmptyContent>
          <Button size="sm" onClick={handleOpenCreate}>
            <HugeiconsIcon
              icon={Add01Icon}
              strokeWidth={2}
              data-icon="inline-start"
            />
            Novo pagamento
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  )

  return (
    <>
      <section aria-label="Pagamentos" className="flex flex-col gap-4">
        <div className="list-enter" style={enterStyle(1)}>
          <CustomerSectionHeader title="Pagamentos" summary={summary}>
            {permissions.canCreate && !isLoadingPermissions ? (
              <Button
                size="sm"
                onClick={handleOpenCreate}
                aria-keyshortcuts="n"
              >
                <HugeiconsIcon
                  icon={Add01Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
                Novo pagamento
                <ShortcutKbd keys={["n"]} data-icon="inline-end" />
              </Button>
            ) : null}
          </CustomerSectionHeader>
        </div>

        {isLoadingTotals ? (
          <CustomerPaymentBalanceBoardSkeleton />
        ) : hasAnyPayment ? (
          <div className="list-enter" style={enterStyle(2)}>
            <CustomerPaymentBalanceBoard
              totals={totals}
              filter={filter}
              onFilterChange={setFilter}
            />
          </div>
        ) : null}

        <div className="list-enter" style={enterStyle(2)}>
          <ListToolbar
            search={searchInput}
            onSearchChange={setSearchInput}
            placeholder="Buscar pagamento"
            searchLabel="Buscar pagamento por evento ou descrição"
            selectedCount={selectedPayments.length}
            selectionLabel="Ações para os pagamentos selecionados"
            onDeleteSelected={
              removableSelected.length > 0
                ? () => handleRequestDelete(removableSelected)
                : undefined
            }
            onClearSelection={() => setRowSelection({})}
            hotkeysEnabled={!isOverlayOpen}
            selectionActions={
              <>
                <SelectPageButton
                  selectedCount={selectedPayments.length}
                  eligibleCount={selectablePayments.length}
                  onSelectPage={() =>
                    setRowSelection(
                      Object.fromEntries(
                        selectablePayments.map((payment) => [payment.id, true])
                      )
                    )
                  }
                />
                {payableSelected.length > 0 ? (
                  <Button
                    size="sm"
                    onClick={() => handleOpenPayMany(payableSelected)}
                  >
                    <HugeiconsIcon
                      icon={Cash01Icon}
                      strokeWidth={2}
                      data-icon="inline-start"
                    />
                    Pagar
                    {payableSelected.length !== selectedPayments.length ? (
                      <span className="tabular-nums">
                        ({payableSelected.length})
                      </span>
                    ) : null}
                  </Button>
                ) : null}
              </>
            }
          >
            <ListFilterMenu
              isFiltering={filter !== "all"}
              groups={[
                {
                  label: "Mostrar",
                  value: filter,
                  options: filterOptions,
                  onChange: (value) =>
                    setFilter(value as CustomerPaymentFilter),
                },
                {
                  label: "Ordenar por",
                  value: sort,
                  options: sortOptions,
                  onChange: (value) => setSort(value as CustomerPaymentSort),
                },
              ]}
            />
          </ListToolbar>
        </div>

        <div className="list-enter" style={enterStyle(3)}>
          <ListCard
            className={cn(
              "transition-opacity duration-150 ease-out",
              isFetching && !isLoading && "opacity-70"
            )}
          >
            {error && !payments ? (
              <ListErrorState
                title="Não foi possível carregar os pagamentos"
                onRetry={refetch}
              />
            ) : (
              <>
                {isLoading || isLoadingPermissions ? (
                  <CustomerPaymentLedgerSkeleton />
                ) : payments && payments.length > 0 ? (
                  <CustomerPaymentLedger
                    payments={payments}
                    sort={sort}
                    permissions={rowPermissions}
                    isSelectable={isSelectable}
                    selection={rowSelection}
                    onSelectionChange={(id, selected) =>
                      setRowSelection((current) => {
                        const next = { ...current }
                        if (selected) next[id] = true
                        else delete next[id]
                        return next
                      })
                    }
                    busyPaymentIds={busyPaymentIds}
                    onPay={handleOpenPay}
                    onEdit={handleOpenEdit}
                    onUnpay={(payment) => void handleUnpay(payment)}
                    onDelete={handleRequestDelete}
                  />
                ) : (
                  emptyState
                )}

                {payments ? (
                  <ListPagination
                    page={page}
                    limit={limit}
                    total={total}
                    onPageChange={setPage}
                    hasPreviousPage={hasPreviousPage}
                    hasNextPage={hasNextPage}
                    isPlaceholder={isPlaceholder}
                    itemLabel="pagamentos"
                  />
                ) : null}
              </>
            )}
          </ListCard>
        </div>
      </section>

      <CustomerPaymentCreateDialog
        isOpen={isCreateOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleSubmitCreate}
        isSubmitting={createMutation.isPending}
        form={createForm}
      />

      <CustomerPaymentPayDialog
        payment={payTarget}
        isOpen={payTarget !== null}
        onClose={() => setPayTarget(null)}
        onSubmit={handleSubmitPay}
        isSubmitting={payMutation.isPending}
        form={payForm}
        canEditAmount={permissions.canUpdateUnlinked}
      />

      <CustomerPaymentPayManyDialog
        payments={payManyTarget}
        isOpen={isPayManyOpen}
        onClose={() => setIsPayManyOpen(false)}
        onSubmit={handleSubmitPayMany}
        isSubmitting={payManyMutation.isPending}
        form={payManyForm}
      />

      <CustomerPaymentEditDialog
        payment={editTarget}
        isOpen={editTarget !== null}
        onClose={() => setEditTarget(null)}
        onSubmit={handleSubmitEdit}
        isSubmitting={updateMutation.isPending}
        form={editForm}
        canEditAmount={permissions.canUpdateUnlinked}
      />

      <DeleteItemsDialog
        items={deleteTarget.map((payment) => ({
          id: payment.id,
          title: payment.title,
          subtitle: describePayment(payment),
        }))}
        noun={["pagamento", "pagamentos"]}
        description={
          deleteTarget.length === 1 && deleteTarget[0]!.seriesId !== null
            ? "A sessão sai do pacote e da agenda, e as demais serão renumeradas."
            : deleteTarget.length === 1 &&
                deleteTarget[0]!.source === "installment"
              ? "A parcela será removida e as demais do plano serão renumeradas."
              : deleteTarget.length === 1
                ? "O pagamento será removido do financeiro de forma permanente."
                : deleteTarget.some((payment) => payment.seriesId !== null)
                  ? "Os pagamentos serão removidos do financeiro; sessões de pacote saem também da agenda e as restantes serão renumeradas."
                  : "Os pagamentos serão removidos do financeiro; parcelas restantes de cada plano serão renumeradas."
        }
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onConfirm={() => void handleConfirmDelete()}
        isPending={isDeleting}
      />
    </>
  )
}

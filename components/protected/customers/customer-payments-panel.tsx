"use client"

import { useEffect, useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  BadgeCheckIcon,
  CalendarClockIcon,
  CalendarX2Icon,
  PlusIcon,
  ReceiptTextIcon,
  SearchIcon,
  SearchXIcon,
  type LucideIcon,
} from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { useCustomerPayments } from "@/hooks/use-customer-payments"
import { toDateValue } from "@/lib/formatters"
import {
  installmentEditFormSchema,
  installmentPayFormSchema,
  type InstallmentEditFormValues,
  type InstallmentPayFormValues,
} from "@/lib/installments"
import { maskBRL, unmaskBRL } from "@/lib/masks"
import {
  customerPaymentFormSchema,
  customerPaymentStatusLabels,
  type CustomerPayment,
  type CustomerPaymentGroup,
  type CustomerPaymentStatus,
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
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"

import {
  CustomerPaymentCreateDialog,
  type CustomerPaymentFormValues,
  type CustomerPaymentSubmit,
} from "./customer-payment-create-dialog"
import {
  CustomerPaymentEditDialog,
  CustomerPaymentPayDialog,
} from "./customer-payment-dialogs"
import {
  CustomerPaymentsEventCard,
  CustomerPaymentsUnlinkedCard,
} from "./customer-payments-event-card"
import { CustomerPaymentsGroupToggle } from "./customer-payments-group-toggle"
import { CustomerPaymentsSection } from "./customer-payments-section"

const SEARCH_DEBOUNCE_MS = 300

const sectionEmptyStates: Record<
  CustomerPaymentStatus,
  { icon: LucideIcon; title: string; description: string }
> = {
  overdue: {
    icon: CalendarX2Icon,
    title: "Nenhum pagamento vencido",
    description: "Nada deste cliente passou da data de vencimento.",
  },
  upcoming: {
    icon: CalendarClockIcon,
    title: "Nenhum pagamento a vencer",
    description: "Não há parcelas nem pagamentos em aberto.",
  },
  paid: {
    icon: BadgeCheckIcon,
    title: "Nenhum pagamento recebido",
    description: "O que for registrado como pago aparece aqui.",
  },
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

/** Mirrors the toolbar and the cards, so nothing shifts when the data lands. */
function PaymentsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-9 w-full rounded-md sm:max-w-xs" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-44 rounded-lg" />
          <Skeleton className="h-9 w-36 rounded-md" />
        </div>
      </div>
      <Skeleton className="h-28 w-full rounded-xl" />
      <Skeleton className="h-28 w-full rounded-xl" />
    </div>
  )
}

export function CustomerPaymentsPanel({ customerId }: { customerId: string }) {
  const [group, setGroup] = useState<CustomerPaymentGroup>("due")
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")

  // Frozen at mount: "overdue" must mean overdue on the viewer's calendar day.
  const today = useMemo(() => toDateValue(new Date()), [])

  useEffect(() => {
    if (searchInput.trim() === search) return

    const timeout = setTimeout(() => {
      setSearch(searchInput.trim())
    }, SEARCH_DEBOUNCE_MS)

    return () => clearTimeout(timeout)
  }, [searchInput, search])

  const {
    sections,
    totals,
    isLoadingTotals,
    eventGroups,
    unlinkedPayments,
    isLoadingEvents,
    errorEvents,
    refetchEvents,
    hasMoreEvents,
    isFetchingMoreEvents,
    fetchMoreEvents,
    permissions,
    isLoadingPermissions,
    errorPermissions,
    createMutation,
    payMutation,
    unpayMutation,
    updateMutation,
    deleteMutation,
    deleteDirectMutation,
    deleteCustomerMutation,
  } = useCustomerPayments(customerId, {
    enabled: true,
    group,
    search,
    today,
  })

  const [isCreateOpen, setCreateOpen] = useState(false)
  const [payTarget, setPayTarget] = useState<CustomerPayment | null>(null)
  const [editTarget, setEditTarget] = useState<CustomerPayment | null>(null)

  const payForm = useForm<InstallmentPayFormValues>({
    resolver: zodResolver(installmentPayFormSchema),
    defaultValues: { occurredOn: "", amount: "", paymentMethod: null },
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

  const pendingId =
    (payMutation.isPending ? (payMutation.variables?.id ?? null) : null) ??
    (unpayMutation.isPending ? (unpayMutation.variables ?? null) : null) ??
    (updateMutation.isPending
      ? (updateMutation.variables?.id ?? null)
      : null) ??
    (deleteMutation.isPending ? (deleteMutation.variables ?? null) : null) ??
    (deleteDirectMutation.isPending
      ? (deleteDirectMutation.variables?.id ?? null)
      : null) ??
    (deleteCustomerMutation.isPending
      ? (deleteCustomerMutation.variables ?? null)
      : null)

  function handleOpenPay(payment: CustomerPayment) {
    payForm.reset({
      occurredOn: today,
      amount: maskBRL(payment.amount),
      paymentMethod: null,
    })
    setPayTarget(payment)
  }

  function handleOpenEdit(payment: CustomerPayment) {
    editForm.reset({
      dueDate: payment.dueDate ?? payment.sortDate,
      amount: maskBRL(payment.amount),
    })
    setEditTarget(payment)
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

  function handleOpenCreate() {
    createForm.reset({
      kind: "paid",
      description: "",
      date: today,
      amount: "",
      category: null,
      paymentMethod: null,
    })
    setCreateOpen(true)
  }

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

  async function handleUnpay(payment: CustomerPayment) {
    try {
      await unpayMutation.mutateAsync(payment.id)
      toast.success("Pagamento desfeito")
    } catch (mutationError) {
      toast.error(
        getErrorMessage(mutationError, "Não foi possível desfazer o pagamento")
      )
    }
  }

  async function handleDelete(payment: CustomerPayment) {
    const isDirect = payment.source === "direct"

    try {
      if (isDirect && payment.eventId) {
        await deleteDirectMutation.mutateAsync({
          id: payment.id,
          eventId: payment.eventId,
        })
      } else if (isDirect) {
        await deleteCustomerMutation.mutateAsync(payment.id)
      } else {
        await deleteMutation.mutateAsync(payment.id)
      }

      toast.success(isDirect ? "Pagamento excluído" : "Parcela excluída")
    } catch (mutationError) {
      toast.error(
        getErrorMessage(
          mutationError,
          isDirect
            ? "Não foi possível excluir o pagamento"
            : "Não foi possível excluir a parcela"
        )
      )
      throw mutationError
    }
  }

  const rowHandlers = {
    permissions: {
      event: {
        canUpdate: permissions.canUpdate,
        canDelete: permissions.canDelete,
      },
      unlinked: {
        canUpdate: permissions.canUpdateUnlinked,
        canDelete: permissions.canDeleteUnlinked,
      },
    },
    pendingId,
    onPay: handleOpenPay,
    onEdit: handleOpenEdit,
    onUnpay: handleUnpay,
    onDelete: handleDelete,
  }

  const createDialog = (
    <CustomerPaymentCreateDialog
      isOpen={isCreateOpen}
      onClose={() => setCreateOpen(false)}
      onSubmit={handleSubmitCreate}
      isSubmitting={createMutation.isPending}
      form={createForm}
    />
  )

  const panelProps = {
    role: "tabpanel" as const,
    id: "customer-panel-payments",
    "aria-labelledby": "customer-tab-payments",
  }

  const isLoadingDue =
    sections.overdue.isLoading ||
    sections.upcoming.isLoading ||
    sections.paid.isLoading
  const isLoading =
    (group === "due" ? isLoadingDue : isLoadingEvents) ||
    isLoadingTotals ||
    isLoadingPermissions

  const error =
    group === "due"
      ? (sections.overdue.error ??
        sections.upcoming.error ??
        sections.paid.error)
      : errorEvents

  const totalCount =
    totals.overdue.count + totals.upcoming.count + totals.paid.count
  const isEmpty = !isLoading && !error && totalCount === 0

  if (isLoading && search === "") {
    return (
      <section {...panelProps}>
        <PaymentsSkeleton />
      </section>
    )
  }

  if (error) {
    return (
      <section {...panelProps}>
        <ListErrorState
          title="Não foi possível carregar os pagamentos"
          onRetry={() => {
            if (group === "due") {
              sections.overdue.refetch()
              sections.upcoming.refetch()
              sections.paid.refetch()
              return
            }

            refetchEvents()
          }}
        />
      </section>
    )
  }

  if (isEmpty && search === "") {
    return (
      <>
        <section {...panelProps}>
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ReceiptTextIcon />
              </EmptyMedia>
              <EmptyTitle>Nenhum pagamento</EmptyTitle>
              <EmptyDescription>
                Ao registrar um pagamento em um evento deste cliente, à vista ou
                parcelado, ele aparece aqui. Um pagamento sem evento pode ser
                lançado direto por aqui.
              </EmptyDescription>
            </EmptyHeader>
            {permissions.canCreate ? (
              <EmptyContent>
                <Button onClick={handleOpenCreate}>
                  <PlusIcon data-icon="inline-start" />
                  Novo pagamento
                </Button>
              </EmptyContent>
            ) : null}
          </Empty>
        </section>

        {createDialog}
      </>
    )
  }

  return (
    <>
      <section {...panelProps} className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <InputGroup className="w-full sm:max-w-xs">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              placeholder="Buscar por evento ou descrição"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              aria-label="Buscar pagamentos por evento ou descrição"
            />
          </InputGroup>

          <div className="flex items-center gap-2">
            <CustomerPaymentsGroupToggle value={group} onChange={setGroup} />

            {permissions.canCreate ? (
              <Button onClick={handleOpenCreate}>
                <PlusIcon data-icon="inline-start" />
                Novo pagamento
              </Button>
            ) : null}
          </div>
        </div>

        {isEmpty ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchIcon />
              </EmptyMedia>
              <EmptyTitle>Nenhum pagamento encontrado</EmptyTitle>
              <EmptyDescription>
                Nada corresponde à busca{" "}
                <span className="font-medium text-foreground">
                  &quot;{search}&quot;
                </span>
                .
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button onClick={() => setSearchInput("")}>
                <SearchXIcon data-icon="inline-start" />
                Limpar busca
              </Button>
            </EmptyContent>
          </Empty>
        ) : group === "due" ? (
          <div className="flex flex-col gap-4">
            {totals.overdue.count > 0 ||
            sections.overdue.payments.length > 0 ? (
              <CustomerPaymentsSection
                title={customerPaymentStatusLabels.overdue}
                total={totals.overdue}
                section={sections.overdue}
                emptyState={sectionEmptyStates.overdue}
                defaultOpen
                {...rowHandlers}
              />
            ) : null}

            <CustomerPaymentsSection
              title={customerPaymentStatusLabels.upcoming}
              total={totals.upcoming}
              section={sections.upcoming}
              emptyState={sectionEmptyStates.upcoming}
              defaultOpen
              {...rowHandlers}
            />

            <CustomerPaymentsSection
              title={customerPaymentStatusLabels.paid}
              total={totals.paid}
              section={sections.paid}
              emptyState={sectionEmptyStates.paid}
              defaultOpen={false}
              {...rowHandlers}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {eventGroups.map((eventGroup) => (
              <CustomerPaymentsEventCard
                key={eventGroup.eventId}
                group={eventGroup}
                {...rowHandlers}
              />
            ))}

            {unlinkedPayments.length > 0 ? (
              <CustomerPaymentsUnlinkedCard
                payments={unlinkedPayments}
                {...rowHandlers}
              />
            ) : null}

            {hasMoreEvents ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="self-start text-muted-foreground"
                disabled={isFetchingMoreEvents}
                onClick={fetchMoreEvents}
              >
                {isFetchingMoreEvents ? "Carregando..." : "Carregar mais"}
              </Button>
            ) : null}
          </div>
        )}
      </section>

      {createDialog}

      <CustomerPaymentPayDialog
        payment={payTarget}
        isOpen={payTarget !== null}
        onClose={() => setPayTarget(null)}
        onSubmit={handleSubmitPay}
        isSubmitting={payMutation.isPending}
        form={payForm}
      />

      <CustomerPaymentEditDialog
        payment={editTarget}
        isOpen={editTarget !== null}
        onClose={() => setEditTarget(null)}
        onSubmit={handleSubmitEdit}
        isSubmitting={updateMutation.isPending}
        form={editForm}
      />
    </>
  )
}

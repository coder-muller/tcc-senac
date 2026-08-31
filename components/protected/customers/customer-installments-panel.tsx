"use client"

import { useEffect, useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { ChevronDownIcon, ReceiptTextIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { useCustomerInstallments } from "@/hooks/use-customer-installments"
import {
  canonicalAmountToCents,
  formatBRL,
  toBRLAmountString,
  toDateValue,
} from "@/lib/formatters"
import {
  installmentEditFormSchema,
  installmentPayFormSchema,
  type CustomerInstallment,
  type InstallmentEditFormValues,
  type InstallmentPayFormValues,
  type InstallmentStatus,
} from "@/lib/installments"
import { maskBRL, unmaskBRL } from "@/lib/masks"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"

import {
  CustomerInstallmentEditDialog,
  CustomerInstallmentPayDialog,
} from "./customer-installment-dialogs"
import { CustomerInstallmentRow } from "./customer-installment-row"

const collapsibleTriggerClassName =
  "mx-2 cursor-pointer items-center gap-0 rounded-lg px-4 py-2 transition-colors duration-150 ease-out-strong outline-none select-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-muted/60"

const collapsiblePanelClassName =
  "h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-200 ease-out-strong data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-[opacity] [&[hidden]:not([hidden='until-found'])]:hidden"

const sectionTitles: Record<InstallmentStatus, string> = {
  overdue: "Vencidas",
  upcoming: "A vencer",
  paid: "Pagas",
}

const sectionEmptyMessages: Record<InstallmentStatus, string> = {
  overdue: "Nenhuma parcela vencida.",
  upcoming: "Nenhuma parcela a vencer.",
  paid: "Nenhuma parcela paga ainda.",
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function getStatus(
  installment: CustomerInstallment,
  today: string
): InstallmentStatus {
  if (installment.transactionId) return "paid"

  return installment.dueDate < today ? "overdue" : "upcoming"
}

function formatCount(count: number) {
  return count === 1 ? "1 parcela" : `${count} parcelas`
}

function InstallmentsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-28 w-full rounded-xl" />
      <Skeleton className="h-28 w-full rounded-xl" />
    </div>
  )
}

function InstallmentsSection({
  status,
  installments,
  defaultOpen,
  canUpdate,
  canDelete,
  pendingId,
  onPay,
  onEdit,
  onUnpay,
  onDelete,
}: {
  status: InstallmentStatus
  installments: CustomerInstallment[]
  defaultOpen: boolean
  canUpdate: boolean
  canDelete: boolean
  pendingId: string | null
  onPay: (installment: CustomerInstallment) => void
  onEdit: (installment: CustomerInstallment) => void
  onUnpay: (installment: CustomerInstallment) => Promise<void>
  onDelete: (installment: CustomerInstallment) => Promise<void>
}) {
  const totalCents = installments.reduce(
    (total, installment) =>
      total +
      canonicalAmountToCents(installment.paidAmount ?? installment.amount),
    0
  )

  return (
    <Collapsible defaultOpen={defaultOpen} className="group/collapsible">
      <Card className="gap-0 py-2">
        <CollapsibleTrigger
          nativeButton={false}
          render={<CardHeader />}
          className={collapsibleTriggerClassName}
        >
          <CardTitle>{sectionTitles[status]}</CardTitle>
          <CardAction className="row-span-1 flex items-center gap-2 self-center">
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatCount(installments.length)}
              {installments.length > 0
                ? ` · ${formatBRL(toBRLAmountString(totalCents))}`
                : ""}
            </span>
            <ChevronDownIcon
              aria-hidden
              className="size-4 text-muted-foreground transition-transform duration-200 ease-out-strong group-data-open/collapsible:rotate-180 motion-reduce:transition-none"
            />
          </CardAction>
        </CollapsibleTrigger>
        <CollapsibleContent className={collapsiblePanelClassName}>
          <CardContent className="gap-1 pt-3 pb-4">
            {installments.length > 0 ? (
              <div className="flex flex-col">
                {installments.map((installment) => (
                  <CustomerInstallmentRow
                    key={installment.id}
                    installment={installment}
                    status={status}
                    canUpdate={canUpdate}
                    canDelete={canDelete}
                    isPending={pendingId === installment.id}
                    onPay={onPay}
                    onEdit={onEdit}
                    onUnpay={onUnpay}
                    onDelete={onDelete}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {sectionEmptyMessages[status]}
              </p>
            )}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}

export function CustomerInstallmentsPanel({
  customerId,
}: {
  customerId: string
}) {
  const {
    installments,
    isLoading,
    error,
    refetch,
    permissions,
    errorPermissions,
    payMutation,
    unpayMutation,
    updateMutation,
    deleteMutation,
  } = useCustomerInstallments(customerId, true)

  const [payTarget, setPayTarget] = useState<CustomerInstallment | null>(null)
  const [editTarget, setEditTarget] = useState<CustomerInstallment | null>(null)

  const payForm = useForm<InstallmentPayFormValues>({
    resolver: zodResolver(installmentPayFormSchema),
    defaultValues: { occurredOn: "", amount: "", paymentMethod: null },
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

  const sections = useMemo(() => {
    const today = toDateValue(new Date())

    return {
      overdue: installments.filter(
        (installment) => getStatus(installment, today) === "overdue"
      ),
      upcoming: installments.filter(
        (installment) => getStatus(installment, today) === "upcoming"
      ),
      paid: installments.filter(
        (installment) => getStatus(installment, today) === "paid"
      ),
    }
  }, [installments])

  const pendingId =
    (payMutation.isPending ? (payMutation.variables?.id ?? null) : null) ??
    (unpayMutation.isPending ? (unpayMutation.variables ?? null) : null) ??
    (updateMutation.isPending
      ? (updateMutation.variables?.id ?? null)
      : null) ??
    (deleteMutation.isPending ? (deleteMutation.variables ?? null) : null)

  function handleOpenPay(installment: CustomerInstallment) {
    payForm.reset({
      occurredOn: toDateValue(new Date()),
      amount: maskBRL(installment.amount),
      paymentMethod: null,
    })
    setPayTarget(installment)
  }

  function handleOpenEdit(installment: CustomerInstallment) {
    editForm.reset({
      dueDate: installment.dueDate,
      amount: maskBRL(installment.amount),
    })
    setEditTarget(installment)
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
      toast.success("Parcela atualizada")
      setEditTarget(null)
    } catch (mutationError) {
      toast.error(
        getErrorMessage(mutationError, "Não foi possível atualizar a parcela")
      )
    }
  }

  async function handleUnpay(installment: CustomerInstallment) {
    try {
      await unpayMutation.mutateAsync(installment.id)
      toast.success("Pagamento desfeito")
    } catch (mutationError) {
      toast.error(
        getErrorMessage(mutationError, "Não foi possível desfazer o pagamento")
      )
    }
  }

  async function handleDelete(installment: CustomerInstallment) {
    try {
      await deleteMutation.mutateAsync(installment.id)
      toast.success("Parcela excluída")
    } catch (mutationError) {
      toast.error(
        getErrorMessage(mutationError, "Não foi possível excluir a parcela")
      )
      throw mutationError
    }
  }

  const panelProps = {
    role: "tabpanel" as const,
    id: "customer-panel-installments",
    "aria-labelledby": "customer-tab-installments",
  }

  if (isLoading) {
    return (
      <section {...panelProps}>
        <InstallmentsSkeleton />
      </section>
    )
  }

  if (error) {
    return (
      <section {...panelProps}>
        <ListErrorState
          title="Não foi possível carregar as parcelas"
          onRetry={() => void refetch()}
        />
      </section>
    )
  }

  if (installments.length === 0) {
    return (
      <section {...panelProps}>
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ReceiptTextIcon />
            </EmptyMedia>
            <EmptyTitle>Nenhuma parcela</EmptyTitle>
            <EmptyDescription>
              Ao registrar um pagamento parcelado em um evento deste cliente, as
              parcelas aparecem aqui.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </section>
    )
  }

  return (
    <>
      <section {...panelProps} className="flex flex-col gap-4">
        {sections.overdue.length > 0 ? (
          <InstallmentsSection
            status="overdue"
            installments={sections.overdue}
            defaultOpen
            canUpdate={permissions.canUpdate}
            canDelete={permissions.canDelete}
            pendingId={pendingId}
            onPay={handleOpenPay}
            onEdit={handleOpenEdit}
            onUnpay={handleUnpay}
            onDelete={handleDelete}
          />
        ) : null}

        <InstallmentsSection
          status="upcoming"
          installments={sections.upcoming}
          defaultOpen
          canUpdate={permissions.canUpdate}
          canDelete={permissions.canDelete}
          pendingId={pendingId}
          onPay={handleOpenPay}
          onEdit={handleOpenEdit}
          onUnpay={handleUnpay}
          onDelete={handleDelete}
        />

        <InstallmentsSection
          status="paid"
          installments={sections.paid}
          defaultOpen={false}
          canUpdate={permissions.canUpdate}
          canDelete={permissions.canDelete}
          pendingId={pendingId}
          onPay={handleOpenPay}
          onEdit={handleOpenEdit}
          onUnpay={handleUnpay}
          onDelete={handleDelete}
        />
      </section>

      <CustomerInstallmentPayDialog
        installment={payTarget}
        isOpen={payTarget !== null}
        onClose={() => setPayTarget(null)}
        onSubmit={handleSubmitPay}
        isSubmitting={payMutation.isPending}
        form={payForm}
      />

      <CustomerInstallmentEditDialog
        installment={editTarget}
        isOpen={editTarget !== null}
        onClose={() => setEditTarget(null)}
        onSubmit={handleSubmitEdit}
        isSubmitting={updateMutation.isPending}
        form={editForm}
      />
    </>
  )
}

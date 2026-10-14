"use client"

import {
  useCallback,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { useBreadcrumbOverride } from "@/components/layout/breadcrumb-override"
import { useCustomer } from "@/hooks/use-customer"
import { useHotkey } from "@/hooks/use-hotkey"
import { useOrganizationFeatureSettings } from "@/hooks/use-organization-settings"
import {
  customerSectionHref,
  resolveCustomerSections,
  type CustomerSection,
} from "@/lib/customers/sections"
import {
  customerFormSchema,
  type CustomerFormInput,
} from "@/server/customers/customer-schema"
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
import { Skeleton } from "@/components/ui/skeleton"

import { CustomerHeader } from "./customer-header"
import { CustomerProperties } from "./customer-properties"
import { CustomerSectionNav } from "./customer-section-nav"
import { CustomersDialog } from "./customers-dialog"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowLeft02Icon, UserIcon } from "@hugeicons/core-free-icons"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

const emptyFormValues: CustomerFormInput = {
  name: "",
  email: "",
  phone: "",
  document: "",
  notes: "",
}

/** Content on the left, the customer's own data on the right; stacked on phones. */
const gridClassName =
  "grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start"

function CustomerDetailSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Skeleton className="size-11 rounded-xl md:size-12" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-6 w-52" />
            <Skeleton className="h-3.5 w-28" />
          </div>
        </div>
        <Skeleton className="h-8 w-24" />
      </div>
      <div className="flex gap-6 border-b pb-3">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-24" />
      </div>
      <div className={gridClassName}>
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-9 w-36" />
          </div>
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    </div>
  )
}

export function CustomerDetailLayout({ children }: { children: ReactNode }) {
  const params = useParams<{ customerId: string }>()
  const customerId = params.customerId
  const router = useRouter()

  const { data: features } = useOrganizationFeatureSettings()
  const anamnesisEnabled = features?.anamnesisEnabled ?? false
  const sections = resolveCustomerSections({ anamnesisEnabled })

  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const {
    customer,
    isLoadingCustomer,
    errorCustomer,
    refetchCustomer,
    isNotFound,
    permissions,
    updateCustomerMutation,
  } = useCustomer(customerId)

  const form = useForm<CustomerFormInput>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: emptyFormValues,
  })

  useBreadcrumbOverride(customer?.name ?? null)

  const canUpdate = permissions?.canUpdate ?? false

  const handleOpenEditDialog = useCallback(() => {
    if (!customer) return

    form.reset({
      name: customer.name,
      email: customer.email ?? "",
      phone: customer.phone ?? "",
      document: customer.document ?? "",
      notes: customer.notes ?? "",
    })
    setIsDialogOpen(true)
  }, [customer, form])

  useHotkey({
    key: "e",
    handler: handleOpenEditDialog,
    enabled: Boolean(customer) && canUpdate && !isDialogOpen,
  })

  const hotkeysEnabled = Boolean(customer) && !isDialogOpen

  const goTo = (section: CustomerSection) =>
    router.push(customerSectionHref(customerId, section))

  // Hooks cannot live in a loop, so each section keeps its own line.
  useHotkey({
    key: "1",
    handler: () => goTo("agenda"),
    enabled: hotkeysEnabled,
  })
  useHotkey({
    key: "2",
    handler: () => goTo("payments"),
    enabled: hotkeysEnabled,
  })
  useHotkey({
    key: "3",
    handler: () => goTo("history"),
    enabled: hotkeysEnabled,
  })
  useHotkey({
    key: "4",
    handler: () => goTo("documents"),
    enabled: hotkeysEnabled,
  })
  useHotkey({
    key: "5",
    handler: () => goTo("anamnesis"),
    enabled: hotkeysEnabled && anamnesisEnabled,
  })

  function resetDialog() {
    setIsDialogOpen(false)
    form.reset(emptyFormValues)
  }

  async function handleSubmitCustomer(data: CustomerFormInput) {
    if (!customer) return

    try {
      await updateCustomerMutation.mutateAsync({
        id: customer.id,
        ...data,
      })
      toast.success("Cliente atualizado")
      resetDialog()
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Não foi possível atualizar o cliente")
      )
    }
  }

  const isSubmitting =
    form.formState.isSubmitting || updateCustomerMutation.isPending

  if (isLoadingCustomer) {
    return <CustomerDetailSkeleton />
  }

  if (isNotFound) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HugeiconsIcon icon={UserIcon} strokeWidth={2} />
          </EmptyMedia>
          <EmptyTitle>Cliente não encontrado</EmptyTitle>
          <EmptyDescription>
            Esse cliente não existe ou não pertence a esta empresa.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            nativeButton={false}
            render={
              <Link href="/customers">
                <HugeiconsIcon
                  icon={ArrowLeft02Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
                Voltar para clientes
              </Link>
            }
          />
        </EmptyContent>
      </Empty>
    )
  }

  if (errorCustomer || !customer) {
    return (
      <ListErrorState
        title="Não foi possível carregar o cliente"
        onRetry={() => void refetchCustomer()}
      />
    )
  }

  return (
    <>
      <div className="flex flex-col gap-6">
        <div className="list-enter" style={enterStyle(1)}>
          <CustomerHeader
            customer={customer}
            canUpdate={canUpdate}
            onEdit={handleOpenEditDialog}
          />
        </div>

        <div className="list-enter" style={enterStyle(2)}>
          <CustomerSectionNav customerId={customer.id} sections={sections} />
        </div>

        <div className={gridClassName}>
          {/* The section swaps underneath a header that stays put. */}
          <div className="min-w-0">{children}</div>

          <div className="list-enter" style={enterStyle(3)}>
            <CustomerProperties customer={customer} />
          </div>
        </div>
      </div>

      <CustomersDialog
        isOpen={isDialogOpen}
        onClose={resetDialog}
        onSubmit={handleSubmitCustomer}
        isSubmitting={isSubmitting}
        selectedCustomer={customer}
        form={form}
      />
    </>
  )
}

"use client"

import { useCallback, useEffect, useState, type CSSProperties } from "react"
import Link from "next/link"
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowLeftIcon, UserIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { useBreadcrumbOverride } from "@/components/layout/breadcrumb-override"
import { useAnamnesisPermissions } from "@/hooks/use-anamnesis-template"
import { useCustomer } from "@/hooks/use-customer"
import { useHotkey } from "@/hooks/use-hotkey"
import { useOrganizationFeatureSettings } from "@/hooks/use-organization-settings"
import {
  DEFAULT_CUSTOMER_TAB,
  isCustomerTab,
  parseCustomerTab,
  resolveCustomerTabs,
  type CustomerTab,
} from "@/lib/customers/tabs"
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

import { CustomerAgendaPanel } from "./customer-agenda-panel"
import { CustomerAnamnesisPanel } from "./customer-anamnesis-panel"
import { CustomerDetailTabs } from "./customer-detail-tabs"
import { CustomerDocumentsPanel } from "./customer-documents-panel"
import { CustomerInstallmentsPanel } from "./customer-installments-panel"
import { CustomerHistoryPanel } from "./customer-history-panel"
import { CustomerHeader } from "./customer-header"
import { CustomerProperties } from "./customer-properties"
import { CustomersDialog } from "./customers-dialog"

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

export function CustomerDetailPage() {
  const params = useParams<{ customerId: string }>()
  const customerId = params.customerId
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const tabParam = searchParams.get("tab")

  const { data: features, isLoading: isLoadingFeatures } =
    useOrganizationFeatureSettings()
  const anamnesisEnabled = features?.anamnesisEnabled ?? false
  const tabs = resolveCustomerTabs({ anamnesisEnabled })
  // Keep a deep link intact until the feature flags resolve, otherwise the
  // normalizing effect would strip `?tab=anamnesis` on first render.
  const tab =
    isLoadingFeatures && tabParam && isCustomerTab(tabParam)
      ? tabParam
      : parseCustomerTab(tabParam, tabs)

  const { data: anamnesisPermissions } = useAnamnesisPermissions()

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

  const canCreate = permissions?.canCreate ?? false
  const canUpdate = permissions?.canUpdate ?? false
  const canDelete = permissions?.canDelete ?? false

  useEffect(() => {
    if (tabParam === tab) return
    if (tabParam === null && tab === DEFAULT_CUSTOMER_TAB) return

    const nextParams = new URLSearchParams(searchParams.toString())

    if (tab === DEFAULT_CUSTOMER_TAB) {
      nextParams.delete("tab")
    } else {
      nextParams.set("tab", tab)
    }

    const query = nextParams.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }, [pathname, router, searchParams, tab, tabParam])

  function setTab(next: CustomerTab) {
    const nextParams = new URLSearchParams(searchParams.toString())

    if (next === DEFAULT_CUSTOMER_TAB) {
      nextParams.delete("tab")
    } else {
      nextParams.set("tab", next)
    }

    const query = nextParams.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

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

  useHotkey({
    key: "1",
    handler: () => setTab("agenda"),
    enabled: Boolean(customer) && !isDialogOpen,
  })

  useHotkey({
    key: "2",
    handler: () => setTab("installments"),
    enabled: Boolean(customer) && !isDialogOpen,
  })

  useHotkey({
    key: "3",
    handler: () => setTab("history"),
    enabled: Boolean(customer) && !isDialogOpen,
  })

  useHotkey({
    key: "4",
    handler: () => setTab("documents"),
    enabled: Boolean(customer) && !isDialogOpen,
  })

  useHotkey({
    key: "5",
    handler: () => setTab("anamnesis"),
    enabled: Boolean(customer) && anamnesisEnabled && !isDialogOpen,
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
    return (
      <div className="flex flex-col gap-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 md:gap-4">
            <Skeleton className="size-11 rounded-xl md:size-13" />
            <Skeleton className="h-7 w-52" />
          </div>
          <Skeleton className="h-8 w-20" />
        </div>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-0">
          <div className="flex flex-col gap-1.5 lg:col-start-2 lg:row-start-1 lg:border-s lg:ps-8">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="mt-4 h-4 w-20" />
            <Skeleton className="h-16 w-full" />
          </div>
          <div className="flex min-w-0 flex-col gap-8 lg:col-start-1 lg:row-start-1 lg:pe-12">
            <Skeleton className="h-9 w-full max-w-xs" />
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-56 w-full rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  if (isNotFound) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <UserIcon />
          </EmptyMedia>
          <EmptyTitle>Cliente não encontrado</EmptyTitle>
          <EmptyDescription>
            Esse cliente não existe ou não pertence a esta organização.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            nativeButton={false}
            render={
              <Link href="/customers">
                <ArrowLeftIcon data-icon="inline-start" />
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
      <div className="flex flex-col gap-10">
        <div className="list-enter" style={enterStyle(1)}>
          <CustomerHeader
            customer={customer}
            canUpdate={canUpdate}
            onEdit={handleOpenEditDialog}
          />
        </div>

        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-0">
          <div
            className="list-enter lg:col-start-2 lg:row-start-1"
            style={enterStyle(2)}
          >
            <CustomerProperties customer={customer} />
          </div>

          <div className="flex min-w-0 flex-col gap-8 lg:col-start-1 lg:row-start-1 lg:pe-12">
            <div className="list-enter" style={enterStyle(3)}>
              <CustomerDetailTabs
                tabs={tabs}
                value={tab}
                onValueChange={setTab}
              />
            </div>

            <div className="list-enter" style={enterStyle(4)}>
              {tab === "agenda" ? (
                <CustomerAgendaPanel customerId={customer.id} />
              ) : null}
              {tab === "installments" ? (
                <CustomerInstallmentsPanel customerId={customer.id} />
              ) : null}
              {tab === "history" ? (
                <CustomerHistoryPanel
                  customerId={customer.id}
                  canCreate={canCreate}
                  canUpdate={canUpdate}
                  canDelete={canDelete}
                />
              ) : null}
              {tab === "documents" ? (
                <CustomerDocumentsPanel
                  customerId={customer.id}
                  canCreate={canCreate}
                  canUpdate={canUpdate}
                  canDelete={canDelete}
                />
              ) : null}
              {tab === "anamnesis" ? (
                <CustomerAnamnesisPanel
                  customerId={customer.id}
                  canFill={anamnesisPermissions?.canFill ?? false}
                />
              ) : null}
            </div>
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

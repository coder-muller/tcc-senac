"use client"

import { useEffect, useState, type CSSProperties } from "react"
import Link from "next/link"
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  ArrowLeftIcon,
  FolderIcon,
  HistoryIcon,
  PencilIcon,
  UserIcon,
} from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { useBreadcrumbOverride } from "@/components/layout/breadcrumb-override"
import { useCustomer } from "@/hooks/use-customer"
import {
  DEFAULT_CUSTOMER_TAB,
  parseCustomerTab,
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
import { CustomerComingSoonPanel } from "./customer-coming-soon-panel"
import { CustomerDetailTabs } from "./customer-detail-tabs"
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
  const tab = parseCustomerTab(tabParam)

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

  function handleOpenEditDialog() {
    if (!customer) return

    form.reset({
      name: customer.name,
      email: customer.email ?? "",
      phone: customer.phone ?? "",
      document: customer.document ?? "",
      notes: customer.notes ?? "",
    })
    setIsDialogOpen(true)
  }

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
      <div className="flex flex-col gap-8">
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-8 w-20" />
        </div>
        <div className="flex flex-col gap-10 lg:flex-row-reverse lg:items-start lg:gap-0">
          <div className="flex flex-col gap-6 lg:w-72 lg:shrink-0">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-8 lg:pe-10">
            <Skeleton className="h-9 w-full max-w-md" />
            <Skeleton className="h-40 w-full" />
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
      <div className="flex flex-col gap-8">
        <div
          className="flex list-enter items-center justify-between gap-4"
          style={enterStyle(1)}
        >
          <h1 className="min-w-0 flex-1 truncate font-heading text-2xl font-semibold tracking-tight">
            {customer.name}
          </h1>
          {canUpdate ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={handleOpenEditDialog}
            >
              <PencilIcon data-icon="inline-start" />
              Editar
            </Button>
          ) : null}
        </div>

        <div className="flex flex-col gap-10 lg:flex-row-reverse lg:items-start lg:gap-0">
          <div className="list-enter lg:w-72 lg:shrink-0" style={enterStyle(2)}>
            <CustomerProperties customer={customer} />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-8 lg:pe-10">
            <div className="list-enter" style={enterStyle(3)}>
              <CustomerDetailTabs value={tab} onValueChange={setTab} />
            </div>

            <div className="list-enter" style={enterStyle(4)}>
              {tab === "agenda" ? (
                <CustomerAgendaPanel customerId={customer.id} />
              ) : null}
              {tab === "history" ? (
                <CustomerComingSoonPanel
                  id="customer-panel-history"
                  labelledBy="customer-tab-history"
                  icon={HistoryIcon}
                  title="Nenhum histórico"
                  description="O histórico deste cliente ainda não está disponível."
                />
              ) : null}
              {tab === "documents" ? (
                <CustomerComingSoonPanel
                  id="customer-panel-documents"
                  labelledBy="customer-tab-documents"
                  icon={FolderIcon}
                  title="Nenhum documento"
                  description="Os documentos deste cliente ainda não estão disponíveis."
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

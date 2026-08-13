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
import { ArrowLeftIcon, PencilIcon, UserIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { useBreadcrumbOverride } from "@/components/layout/breadcrumb-override"
import { useCustomer } from "@/hooks/use-customer"
import {
  DEFAULT_CUSTOMER_TAB,
  parseCustomerTab,
  type EnabledCustomerTab,
} from "@/lib/customers/tabs"
import { formatPhone } from "@/lib/formatters"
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
import { CustomerDetailTabs } from "./customer-detail-tabs"
import { CustomerProfilePanel } from "./customer-profile-panel"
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

function contactLine(customer: { phone: string | null; email: string | null }) {
  return [customer.phone ? formatPhone(customer.phone) : null, customer.email]
    .filter(Boolean)
    .join(" · ")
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

    const params = new URLSearchParams(searchParams.toString())

    if (tab === DEFAULT_CUSTOMER_TAB) {
      params.delete("tab")
    } else {
      params.set("tab", tab)
    }

    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }, [pathname, router, searchParams, tab, tabParam])

  function setTab(next: EnabledCustomerTab) {
    const params = new URLSearchParams(searchParams.toString())

    if (next === DEFAULT_CUSTOMER_TAB) {
      params.delete("tab")
    } else {
      params.set("tab", next)
    }

    const query = params.toString()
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
  const meta = customer ? contactLine(customer) : ""

  if (isLoadingCustomer) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-9 w-full max-w-md" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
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
      <div className="flex flex-col gap-6">
        <header
          className="flex list-enter items-start justify-between gap-3"
          style={enterStyle(1)}
        >
          <div className="min-w-0">
            <h1 className="truncate font-heading text-2xl font-semibold tracking-tight">
              {customer.name}
            </h1>
            {meta ? (
              <p className="mt-1 truncate text-sm text-muted-foreground">
                {meta}
              </p>
            ) : null}
          </div>
          {canUpdate ? (
            <Button
              type="button"
              variant="outline"
              className="shrink-0"
              onClick={handleOpenEditDialog}
            >
              <PencilIcon data-icon="inline-start" />
              <span className="hidden sm:inline">Editar</span>
            </Button>
          ) : null}
        </header>

        <div className="list-enter" style={enterStyle(2)}>
          <CustomerDetailTabs value={tab} onValueChange={setTab} />
        </div>

        <div className="list-enter" style={enterStyle(3)}>
          {tab === "profile" ? (
            <CustomerProfilePanel customer={customer} />
          ) : (
            <CustomerAgendaPanel customerId={customer.id} />
          )}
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

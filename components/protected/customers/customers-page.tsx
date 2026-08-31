"use client"

import type { CSSProperties } from "react"
import { useCallback, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { PlusIcon, SearchIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { useCustomers } from "@/hooks/use-customers"
import { useHotkey } from "@/hooks/use-hotkey"
import type { Customer } from "@/lib/db/schema"
import {
  customerFormSchema,
  type CustomerFormInput,
} from "@/server/customers/customer-schema"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"

import { CustomersDialog } from "./customers-dialog"
import { CustomersEmptyState } from "./empty-state"
import { CustomersErrorState } from "./error-state"
import { CustomersLoadingState } from "./loading-state"
import { CustomersNoResultState } from "./no-result-state"
import { CustomersPagination } from "./customers-pagination"
import { CustomersStatusFilter } from "./customers-status-filter"
import { CustomersTable } from "./customers-table"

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

export function CustomersPage() {
  const [deletingCustomerId, setDeletingCustomerId] = useState<string | null>(
    null
  )
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null
  )
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const {
    customers,
    isLoadingCustomers,
    isFetchingCustomers,
    errorCustomers,
    refetchCustomers,
    permissions,
    createCustomerMutation,
    updateCustomerMutation,
    deleteCustomerMutation,
    handlePageChange,
    handleSearchChange,
    handleStatusChange,
    clearListFilters,
    hasCustomers,
    hasNextPage,
    hasPreviousPage,
    page,
    limit,
    search,
    searchInput,
    status,
  } = useCustomers()

  const form = useForm<CustomerFormInput>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: emptyFormValues,
  })

  const canCreate = permissions?.canCreate ?? false
  const canUpdate = permissions?.canUpdate ?? false
  const canDelete = permissions?.canDelete ?? false

  const handleOpenCreateDialog = useCallback(() => {
    setSelectedCustomer(null)
    form.reset(emptyFormValues)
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
    enabled: !isDialogOpen,
  })

  useHotkey({
    key: "n",
    handler: handleOpenCreateDialog,
    enabled: canCreate && !isDialogOpen,
  })

  function handleOpenEditDialog(customer: Customer) {
    setSelectedCustomer(customer)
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
    setSelectedCustomer(null)
    setIsDialogOpen(false)
    form.reset(emptyFormValues)
  }

  async function handleSubmitCustomer(data: CustomerFormInput) {
    try {
      if (selectedCustomer) {
        await updateCustomerMutation.mutateAsync({
          id: selectedCustomer.id,
          ...data,
        })
        toast.success("Cliente atualizado")
      } else {
        await createCustomerMutation.mutateAsync(data)
        toast.success("Cliente criado")
      }
      resetDialog()
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          selectedCustomer
            ? "Não foi possível atualizar o cliente"
            : "Não foi possível criar o cliente"
        )
      )
    }
  }

  async function handleDeleteCustomer(customerId: string) {
    setDeletingCustomerId(customerId)

    try {
      await deleteCustomerMutation.mutateAsync(customerId)
      toast.success("Cliente excluído")
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível excluir o cliente"))
      throw error
    } finally {
      setDeletingCustomerId(null)
    }
  }

  const isSubmitting =
    form.formState.isSubmitting ||
    createCustomerMutation.isPending ||
    updateCustomerMutation.isPending

  const content = (() => {
    if (isLoadingCustomers) {
      return <CustomersLoadingState />
    }

    if (errorCustomers) {
      return <CustomersErrorState onRetry={() => refetchCustomers()} />
    }

    if (!hasCustomers && (search || status !== "all")) {
      return (
        <CustomersNoResultState
          search={search}
          status={status}
          onClear={clearListFilters}
        />
      )
    }

    if (!hasCustomers) {
      return (
        <CustomersEmptyState
          onCreate={handleOpenCreateDialog}
          canCreate={canCreate}
        />
      )
    }

    return (
      <div
        className={cn(
          "overflow-hidden rounded-lg border",
          isFetchingCustomers && "animate-pulse"
        )}
      >
        <CustomersTable
          customers={customers?.data ?? []}
          canUpdate={canUpdate}
          canDelete={canDelete}
          onEdit={handleOpenEditDialog}
          onDelete={handleDeleteCustomer}
          deletingCustomerId={deletingCustomerId}
        />

        <CustomersPagination
          page={page}
          limit={limit}
          total={customers?.total || 0}
          onPageChange={handlePageChange}
          hasPreviousPage={hasPreviousPage}
          hasNextPage={hasNextPage}
        />
      </div>
    )
  })()

  return (
    <>
      <div className="flex flex-col gap-4">
        <div className="flex list-enter flex-col gap-1" style={enterStyle(1)}>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Clientes
          </h1>
          <p className="text-sm text-muted-foreground">
            Gerencie os clientes da organização.
          </p>
        </div>

        <div
          className="flex list-enter flex-col gap-2 md:flex-row md:items-center md:justify-between"
          style={enterStyle(2)}
        >
          <InputGroup className="w-full md:max-w-sm">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              ref={searchInputRef}
              placeholder="Buscar cliente"
              value={searchInput}
              onChange={(event) => handleSearchChange(event.target.value)}
              aria-label="Buscar cliente"
              aria-keyshortcuts="/"
            />
            <InputGroupAddon align="inline-end" className="hidden md:flex">
              <ShortcutKbd keys={["/"]} grouped={false} />
            </InputGroupAddon>
          </InputGroup>
          <div className="flex items-center gap-2">
            <div className="flex-1 md:flex-none">
              <CustomersStatusFilter
                value={status}
                onChange={handleStatusChange}
              />
            </div>
            {canCreate ? (
              <Button onClick={handleOpenCreateDialog} aria-keyshortcuts="n">
                <PlusIcon data-icon="inline-start" />
                <span className="hidden md:inline">Novo cliente</span>
                <span className="md:hidden">Cliente</span>
                <ShortcutKbd keys={["n"]} data-icon="inline-end" />
              </Button>
            ) : null}
          </div>
        </div>

        <div className="list-enter" style={enterStyle(3)}>
          {content}
        </div>
      </div>

      <CustomersDialog
        isOpen={isDialogOpen}
        onClose={resetDialog}
        onSubmit={handleSubmitCustomer}
        isSubmitting={isSubmitting}
        selectedCustomer={selectedCustomer}
        form={form}
      />
    </>
  )
}

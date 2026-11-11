"use client"

import type { CSSProperties } from "react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import type { RowSelectionState } from "@tanstack/react-table"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { useCustomersList } from "@/hooks/use-customers"
import { useHotkey } from "@/hooks/use-hotkey"
import {
  customerFormSchema,
  type CustomerFormInput,
  type CustomerListItem,
} from "@/server/customers/customer-schema"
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

import { CustomersDialog } from "./customers-dialog"
import { CustomersErrorState } from "./error-state"
import { ListLoadMore } from "@/components/protected/list/list-load-more"
import { useRowHighlight } from "@/components/protected/list/use-row-highlight"
import { useRowMotion } from "@/components/protected/list/use-row-motion"
import { CustomersTable } from "./customers-table"
import { CustomersToolbar } from "./customers-toolbar"
import { DeleteCustomersDialog } from "./delete-customers-dialog"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  UserGroupIcon,
  FilterRemoveIcon,
} from "@hugeicons/core-free-icons"

function getCustomerId(customer: CustomerListItem) {
  return customer.id
}

const NO_BUSY_CUSTOMERS: ReadonlySet<string> = new Set()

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
  const {
    customers,
    isLoadingCustomers,
    isFetchingCustomers,
    errorCustomers,
    refetchCustomers,
    permissions,
    createCustomerMutation,
    updateCustomerMutation,
    deleteCustomersMutation,
    handleSearchChange,
    handleStatusChange,
    handleSortChange,
    clearListFilters,
    query,
    search,
    searchInput,
    status,
    sort,
  } = useCustomersList()

  const form = useForm<CustomerFormInput>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: emptyFormValues,
  })

  const canCreate = permissions?.canCreate ?? false
  const canUpdate = permissions?.canUpdate ?? false
  const canDelete = permissions?.canDelete ?? false

  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerListItem | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  // Targets outlive their dialog so the content holds while it fades out.
  const [deleteTarget, setDeleteTarget] = useState<CustomerListItem[]>([])
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  const filtersKey = JSON.stringify([search, status, sort])
  const motion = useRowMotion(customers, getCustomerId, filtersKey)
  const { highlight, onOpenChangeComplete, rowClassName } = useRowHighlight(
    customers,
    getCustomerId,
    filtersKey,
    isDialogOpen,
    motion.enter
  )

  // Selection survives scrolling but not a new search, filter or sort: those
  // change which rows the selection was about.
  const [previousFiltersKey, setPreviousFiltersKey] = useState(filtersKey)

  if (filtersKey !== previousFiltersKey) {
    setPreviousFiltersKey(filtersKey)
    setRowSelection({})
  }

  // Selected rows may leave the loaded list (a refetch, a new page order);
  // remember every customer seen so the dialog can still name them.
  const [customersById, setCustomersById] = useState<
    ReadonlyMap<string, CustomerListItem>
  >(() => new Map())

  const unseenCustomers =
    customers?.filter(
      (customer) => customersById.get(customer.id) !== customer
    ) ?? []

  if (unseenCustomers.length > 0) {
    const next = new Map(customersById)

    for (const customer of unseenCustomers) {
      next.set(customer.id, customer)
    }

    setCustomersById(next)
  }

  const selectedCustomers = useMemo(
    () =>
      Object.keys(rowSelection)
        .filter((id) => rowSelection[id])
        .map((id) => customersById.get(id))
        .filter((customer) => customer !== undefined),
    [customersById, rowSelection]
  )

  const busyCustomerIds = useMemo<ReadonlySet<string>>(() => {
    if (
      deleteCustomersMutation.isPending &&
      deleteCustomersMutation.variables
    ) {
      return new Set(deleteCustomersMutation.variables)
    }

    return NO_BUSY_CUSTOMERS
  }, [deleteCustomersMutation.isPending, deleteCustomersMutation.variables])

  const handleOpenCreateDialog = useCallback(() => {
    setSelectedCustomer(null)
    form.reset(emptyFormValues)
    setIsDialogOpen(true)
  }, [form])

  const handleOpenEditDialog = useCallback(
    (customer: CustomerListItem) => {
      setSelectedCustomer(customer)
      form.reset({
        name: customer.name,
        email: customer.email ?? "",
        phone: customer.phone ?? "",
        document: customer.document ?? "",
        notes: customer.notes ?? "",
      })
      setIsDialogOpen(true)
    },
    [form]
  )

  const handleRequestDelete = useCallback((targets: CustomerListItem[]) => {
    if (targets.length > 0) {
      setDeleteTarget(targets)
      setIsDeleteOpen(true)
    }
  }, [])

  const isOverlayOpen = isDialogOpen || isDeleteOpen

  // With the previous page held on screen, a failed fetch has nowhere to
  // draw itself; say so, or the URL and the rows quietly drift apart.
  useEffect(() => {
    if (!errorCustomers || !customers) return

    // One fixed id: repeated failures update the toast instead of stacking.
    toast.error("Não foi possível atualizar a lista", {
      id: "customers-refetch-error",
      description: getErrorMessage(errorCustomers, ""),
      action: {
        label: "Tentar de novo",
        onClick: () => void refetchCustomers(),
      },
    })
  }, [customers, errorCustomers, refetchCustomers])

  useHotkey({
    key: "n",
    handler: handleOpenCreateDialog,
    enabled: canCreate && !isOverlayOpen,
  })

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
        const created = await createCustomerMutation.mutateAsync(data)
        highlight(created.id)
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

  function handleConfirmDelete() {
    const count = deleteTarget.length

    if (count === 0) {
      return
    }

    deleteCustomersMutation.mutate(
      deleteTarget.map((customer) => customer.id),
      {
        onSuccess: () => {
          motion.exit(deleteTarget.map((customer) => customer.id))
          setIsDeleteOpen(false)
          setRowSelection({})
          toast.success(
            count === 1
              ? `${deleteTarget[0].name} foi excluído`
              : `${count} clientes foram excluídos`
          )
        },
        onError: (error) => {
          // Part of the batch may be gone already; a fresh selection beats a
          // retry that a stale customer would block every time.
          setIsDeleteOpen(false)
          setRowSelection({})
          toast.error(
            getErrorMessage(error, "Não foi possível excluir os clientes")
          )
        },
      }
    )
  }

  const isSubmitting =
    form.formState.isSubmitting ||
    createCustomerMutation.isPending ||
    updateCustomerMutation.isPending

  const isFiltering = search !== "" || status !== "all"

  const emptyState = (
    <Empty className="border-0 py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {isFiltering ? (
            <HugeiconsIcon icon={FilterRemoveIcon} strokeWidth={2} />
          ) : (
            <HugeiconsIcon icon={UserGroupIcon} strokeWidth={2} />
          )}
        </EmptyMedia>
        <EmptyTitle className="text-base">
          {isFiltering
            ? "Nenhum cliente encontrado"
            : "Nenhum cliente cadastrado"}
        </EmptyTitle>
        <EmptyDescription>
          {isFiltering
            ? "Nenhum cliente corresponde à busca ou ao filtro aplicado."
            : "Cadastre o primeiro cliente para organizar eventos e histórico."}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        {isFiltering ? (
          <Button variant="outline" size="sm" onClick={clearListFilters}>
            Limpar filtros
          </Button>
        ) : canCreate ? (
          <Button variant="outline" size="sm" onClick={handleOpenCreateDialog}>
            <HugeiconsIcon
              icon={Add01Icon}
              strokeWidth={2}
              data-icon="inline-start"
            />
            Novo cliente
          </Button>
        ) : null}
      </EmptyContent>
    </Empty>
  )

  return (
    <>
      <div className="flex flex-col gap-6">
        <div
          className="flex list-enter flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          style={enterStyle(1)}
        >
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              Clientes
            </h1>
            <p className="text-sm text-pretty text-muted-foreground">
              Gerencie os clientes da empresa.
            </p>
          </div>
          {canCreate ? (
            <Button
              onClick={handleOpenCreateDialog}
              aria-keyshortcuts="n"
              className="w-full shrink-0 sm:w-auto"
            >
              <HugeiconsIcon
                icon={Add01Icon}
                strokeWidth={2}
                data-icon="inline-start"
              />
              Novo cliente
              <ShortcutKbd keys={["n"]} data-icon="inline-end" />
            </Button>
          ) : null}
        </div>

        <p role="status" className="sr-only">
          {isFetchingCustomers && customers && !query.isFetchingNextPage
            ? "Atualizando clientes…"
            : ""}
        </p>

        <div className="flex flex-col gap-4">
          <div className="list-enter" style={enterStyle(2)}>
            <CustomersToolbar
              search={searchInput}
              onSearchChange={handleSearchChange}
              status={status}
              sort={sort}
              onStatusChange={handleStatusChange}
              onSortChange={handleSortChange}
              selectedCount={selectedCustomers.length}
              onDeleteSelected={() => handleRequestDelete(selectedCustomers)}
              onClearSelection={() => setRowSelection({})}
              hotkeysEnabled={!isOverlayOpen}
            />
          </div>

          <div className="list-enter" style={enterStyle(3)}>
            {errorCustomers && !customers ? (
              <CustomersErrorState onRetry={() => void refetchCustomers()} />
            ) : (
              <div className="overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10 dark:ring-input">
                <CustomersTable
                  customers={motion.rows}
                  isLoading={isLoadingCustomers}
                  isFetching={isFetchingCustomers}
                  canUpdate={canUpdate}
                  canDelete={canDelete}
                  busyCustomerIds={busyCustomerIds}
                  rowSelection={rowSelection}
                  onRowSelectionChange={setRowSelection}
                  onEdit={handleOpenEditDialog}
                  onDelete={handleRequestDelete}
                  emptyState={emptyState}
                  rowMotion={motion}
                  rowClassName={rowClassName}
                  footer={<ListLoadMore query={query} />}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <CustomersDialog
        isOpen={isDialogOpen}
        onClose={resetDialog}
        onSubmit={handleSubmitCustomer}
        isSubmitting={isSubmitting}
        selectedCustomer={selectedCustomer}
        form={form}
        onOpenChangeComplete={onOpenChangeComplete}
      />

      <DeleteCustomersDialog
        customers={deleteTarget}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onConfirm={handleConfirmDelete}
        isPending={deleteCustomersMutation.isPending}
      />
    </>
  )
}

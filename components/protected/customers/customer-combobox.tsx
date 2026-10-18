"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

import { useCustomers } from "@/hooks/use-customers"
import { cn } from "@/lib/utils"
import { customerFormSchema } from "@/server/customers/customer-schema"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command"
import {
  ResponsivePopover,
  ResponsivePopoverContent,
  ResponsivePopoverTrigger,
} from "@/components/ui/responsive-popover"
import { Spinner } from "@/components/ui/spinner"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  UnfoldMoreIcon,
  Add01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons"

const SEARCH_DEBOUNCE_MS = 300
const COMBOBOX_LIMIT = 20
const CREATE_CUSTOMER_VALUE = "create-customer"

export type CustomerOption = {
  id: string
  name: string
}

type CustomerComboboxProps = {
  value: CustomerOption | null
  onChange: (customer: CustomerOption | null) => void
  disabled?: boolean
  id?: string
  name?: string
  placeholder?: string
  "aria-invalid"?: boolean
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function normalizeName(value: string) {
  return value
    .trim()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("pt-BR")
}

function hasExactNameMatch(items: { name: string }[], query: string) {
  const normalized = normalizeName(query)

  return items.some((item) => normalizeName(item.name) === normalized)
}

function CreateCustomerItem({
  name,
  isCreating,
  hasDuplicateName,
  onSelect,
}: {
  name: string
  isCreating: boolean
  hasDuplicateName: boolean
  onSelect: () => void
}) {
  return (
    <div className="sticky bottom-0 z-10 border-t bg-muted p-1">
      <CommandItem
        value={CREATE_CUSTOMER_VALUE}
        disabled={isCreating}
        className={cn(
          "rounded-md py-2 data-selected:bg-background",
          hasDuplicateName && "items-start"
        )}
        onSelect={onSelect}
      >
        <span
          aria-hidden
          className={cn(
            "flex size-5 shrink-0 items-center justify-center rounded-full border border-dashed border-muted-foreground/50",
            hasDuplicateName && "mt-0.5"
          )}
        >
          {isCreating ? (
            <Spinner className="size-3" />
          ) : (
            <HugeiconsIcon
              icon={Add01Icon}
              strokeWidth={2}
              className="size-3 text-muted-foreground"
            />
          )}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate">
            {hasDuplicateName ? (
              "Criar mesmo assim"
            ) : (
              <>
                Criar{" "}
                <span className="font-medium text-foreground">«{name}»</span>
              </>
            )}
          </span>
          {hasDuplicateName ? (
            <span className="text-xs text-muted-foreground">
              Já existe um cliente com esse nome
            </span>
          ) : null}
        </span>
        <CommandShortcut className="hidden" />
      </CommandItem>
    </div>
  )
}

export function CustomerCombobox({
  value,
  onChange,
  disabled,
  id,
  name,
  placeholder = "Selecionar cliente",
  "aria-invalid": ariaInvalid,
}: CustomerComboboxProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [search, setSearch] = useState("")

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setSearch(query.trim())
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
  }, [query])

  const {
    customers,
    isLoadingCustomers,
    isFetchingCustomers,
    errorCustomers,
    permissions,
    createCustomerMutation,
  } = useCustomers({
    search,
    page: 1,
    limit: COMBOBOX_LIMIT,
  })

  const items = customers?.data ?? []
  const isPending =
    isLoadingCustomers || (isFetchingCustomers && items.length === 0)
  const isCreating = createCustomerMutation.isPending
  const trimmedQuery = query.trim()
  const canCreate = permissions?.canCreate ?? false
  const canShowCreate =
    canCreate &&
    !disabled &&
    !errorCustomers &&
    !isPending &&
    customerFormSchema.shape.name.safeParse(trimmedQuery).success
  const hasDuplicateName =
    canShowCreate && hasExactNameMatch(items, trimmedQuery)

  function handleOpenChange(next: boolean) {
    if (!next && isCreating) {
      return
    }

    setOpen(next)
    if (!next) {
      setQuery("")
      setSearch("")
    }
  }

  function handleClear() {
    onChange(null)
  }

  async function handleCreate() {
    if (!canShowCreate || isCreating) {
      return
    }

    try {
      const customer = await createCustomerMutation.mutateAsync({
        name: trimmedQuery,
        email: "",
        phone: "",
        document: "",
        notes: "",
      })

      onChange({ id: customer.id, name: customer.name })
      setOpen(false)
      setQuery("")
      setSearch("")
      toast.success("Cliente criado")
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível criar o cliente"))
    }
  }

  return (
    <div className="flex w-full items-center gap-1">
      <ResponsivePopover open={open} onOpenChange={handleOpenChange}>
        <ResponsivePopoverTrigger
          disabled={disabled}
          render={
            <Button
              id={id}
              name={name}
              type="button"
              variant="outline"
              aria-expanded={open}
              aria-invalid={ariaInvalid}
              className="w-full min-w-0 flex-1 justify-between font-normal"
            />
          }
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value?.name ?? placeholder}
          </span>
          <HugeiconsIcon
            icon={UnfoldMoreIcon}
            strokeWidth={2}
            data-icon="inline-end"
            className="opacity-50"
          />
        </ResponsivePopoverTrigger>
        <ResponsivePopoverContent
          title="Cliente"
          sheetClassName="h-[calc(100dvh-6rem)]"
          sheetInitialFocus
          align="start"
          className="w-[var(--anchor-width)] gap-0 p-0"
        >
          <Command shouldFilter={false} className="p-0">
            <CommandInput
              placeholder="Buscar cliente..."
              value={query}
              disabled={isCreating}
              onValueChange={setQuery}
            />
            <CommandList className={canShowCreate ? "scroll-pb-14" : undefined}>
              {errorCustomers ? (
                <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                  Não foi possível carregar os clientes.
                </p>
              ) : isPending ? (
                <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                  Carregando...
                </p>
              ) : (
                <>
                  {items.length === 0 && !canShowCreate ? (
                    <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                  ) : null}
                  {items.length > 0 ? (
                    <CommandGroup>
                      {items.map((customer) => (
                        <CommandItem
                          key={customer.id}
                          value={customer.id}
                          data-checked={customer.id === value?.id}
                          disabled={isCreating}
                          onSelect={() => {
                            onChange(
                              customer.id === value?.id
                                ? null
                                : { id: customer.id, name: customer.name }
                            )
                            setOpen(false)
                          }}
                        >
                          {customer.name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  ) : null}
                  {canShowCreate ? (
                    <CreateCustomerItem
                      name={trimmedQuery}
                      isCreating={isCreating}
                      hasDuplicateName={hasDuplicateName}
                      onSelect={() => {
                        void handleCreate()
                      }}
                    />
                  ) : null}
                </>
              )}
            </CommandList>
          </Command>
        </ResponsivePopoverContent>
      </ResponsivePopover>
      {value ? (
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={disabled || isCreating}
          aria-label="Limpar cliente"
          onClick={handleClear}
        >
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
        </Button>
      ) : null}
    </div>
  )
}

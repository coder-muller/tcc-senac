"use client"

import { useEffect, useState } from "react"
import { ChevronsUpDownIcon, XIcon } from "lucide-react"

import { useCustomers } from "@/hooks/use-customers"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

const SEARCH_DEBOUNCE_MS = 300
const COMBOBOX_LIMIT = 20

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

  const { customers, isLoadingCustomers, isFetchingCustomers, errorCustomers } =
    useCustomers({
      search,
      page: 1,
      limit: COMBOBOX_LIMIT,
    })

  const items = customers?.data ?? []
  const isPending =
    isLoadingCustomers || (isFetchingCustomers && items.length === 0)

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      setQuery("")
      setSearch("")
    }
  }

  function handleClear() {
    onChange(null)
  }

  return (
    <div className="flex w-full items-center gap-1">
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger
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
          <ChevronsUpDownIcon data-icon="inline-end" className="opacity-50" />
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--anchor-width)] gap-0 p-0"
        >
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Buscar cliente..."
              value={query}
              onValueChange={setQuery}
            />
            <CommandList>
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
                  <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                  <CommandGroup>
                    {items.map((customer) => (
                      <CommandItem
                        key={customer.id}
                        value={customer.id}
                        data-checked={customer.id === value?.id}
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
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value ? (
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={disabled}
          aria-label="Limpar cliente"
          onClick={handleClear}
        >
          <XIcon />
        </Button>
      ) : null}
    </div>
  )
}

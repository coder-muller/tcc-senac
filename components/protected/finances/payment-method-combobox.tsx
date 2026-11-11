"use client"

import { useMemo, useState } from "react"
import {
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHOD_VALUES,
} from "@/lib/finances/payment-method"
import type { PaymentMethod } from "@/lib/db/schema"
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
  ResponsivePopover,
  ResponsivePopoverContent,
  ResponsivePopoverTrigger,
} from "@/components/ui/responsive-popover"
import { HugeiconsIcon } from "@hugeicons/react"
import { UnfoldMoreIcon, Cancel01Icon } from "@hugeicons/core-free-icons"

type PaymentMethodComboboxProps = {
  value: PaymentMethod | null
  onChange: (paymentMethod: PaymentMethod | null) => void
  disabled?: boolean
  id?: string
  name?: string
  placeholder?: string
  "aria-invalid"?: boolean
}

function normalizeName(value: string) {
  return value
    .trim()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("pt-BR")
}

export function PaymentMethodCombobox({
  value,
  onChange,
  disabled,
  id,
  name,
  placeholder = "Selecionar método",
  "aria-invalid": ariaInvalid,
}: PaymentMethodComboboxProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  const items = useMemo(() => {
    const normalizedQuery = normalizeName(query)

    if (!normalizedQuery) {
      return PAYMENT_METHOD_VALUES
    }

    return PAYMENT_METHOD_VALUES.filter((method) =>
      normalizeName(PAYMENT_METHOD_LABEL[method]).includes(normalizedQuery)
    )
  }, [query])

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      setQuery("")
    }
  }

  function handleClear() {
    onChange(null)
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
            {value ? PAYMENT_METHOD_LABEL[value] : placeholder}
          </span>
          <HugeiconsIcon
            icon={UnfoldMoreIcon}
            strokeWidth={2}
            data-icon="inline-end"
            className="opacity-50"
          />
        </ResponsivePopoverTrigger>
        <ResponsivePopoverContent
          title="Método de pagamento"
          sheetSize="full"
          align="start"
          className="w-[var(--anchor-width)] gap-0 p-0"
        >
          <Command shouldFilter={false} className="p-0">
            <CommandInput
              placeholder="Buscar método..."
              value={query}
              onValueChange={setQuery}
            />
            <CommandList>
              {items.length === 0 ? (
                <CommandEmpty>Nenhum método encontrado.</CommandEmpty>
              ) : (
                <CommandGroup>
                  {items.map((method) => (
                    <CommandItem
                      key={method}
                      value={method}
                      data-checked={method === value}
                      onSelect={() => {
                        onChange(method === value ? null : method)
                        setOpen(false)
                      }}
                    >
                      {PAYMENT_METHOD_LABEL[method]}
                    </CommandItem>
                  ))}
                </CommandGroup>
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
          disabled={disabled}
          aria-label="Limpar método de pagamento"
          onClick={handleClear}
        >
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
        </Button>
      ) : null}
    </div>
  )
}

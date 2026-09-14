"use client"

import { useCallback, useRef } from "react"
import { SearchIcon, XIcon } from "lucide-react"

import { useHotkey } from "@/hooks/use-hotkey"
import { cn } from "@/lib/utils"
import type {
  CustomerInstallmentFilter,
  CustomerSort,
} from "@/server/customers/customer-schema"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"

import { CustomersFilterMenu } from "./customers-filter-menu"

// Both layers share one grid cell, so swapping them never moves the table.
// The hidden layer is inert and slides 4px while it fades; reduced motion
// keeps only the fade.
const layerClassName =
  "col-start-1 row-start-1 flex w-full items-center gap-2 transition-[opacity,translate] duration-150 ease-(--ease-out-strong) data-[active=false]:pointer-events-none data-[active=false]:-translate-y-1 data-[active=false]:opacity-0 motion-reduce:transition-opacity motion-reduce:data-[active=false]:translate-y-0"

type CustomersToolbarProps = {
  search: string
  onSearchChange: (value: string) => void
  status: CustomerInstallmentFilter
  sort: CustomerSort
  onStatusChange: (value: CustomerInstallmentFilter) => void
  onSortChange: (value: CustomerSort) => void
  selectedCount: number
  onDeleteSelected: () => void
  onClearSelection: () => void
  hotkeysEnabled: boolean
}

export function CustomersToolbar({
  search,
  onSearchChange,
  status,
  sort,
  onStatusChange,
  onSortChange,
  selectedCount,
  onDeleteSelected,
  onClearSelection,
  hotkeysEnabled,
}: CustomersToolbarProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const isSelecting = selectedCount > 0

  const focusSearch = useCallback(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  useHotkey({
    key: "/",
    handler: focusSearch,
    enabled: hotkeysEnabled && !isSelecting,
  })

  return (
    <div className="grid w-full">
      <div
        data-active={!isSelecting}
        inert={isSelecting ? true : undefined}
        className={layerClassName}
      >
        <InputGroup className="bg-card">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            ref={inputRef}
            placeholder="Buscar cliente"
            aria-label="Buscar cliente por nome, e-mail, telefone ou documento"
            aria-keyshortcuts="/"
            autoComplete="off"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            onKeyDown={(event) => {
              // Escape clears first, then a second press leaves the field.
              if (event.key === "Escape") {
                if (search) {
                  event.preventDefault()
                  onSearchChange("")
                } else {
                  event.currentTarget.blur()
                }
              }
            }}
          />
          <InputGroupAddon align="inline-end" className="hidden md:flex">
            <ShortcutKbd keys={["/"]} grouped={false} />
          </InputGroupAddon>
        </InputGroup>

        <CustomersFilterMenu
          status={status}
          sort={sort}
          onStatusChange={onStatusChange}
          onSortChange={onSortChange}
        />
      </div>

      <div
        role="toolbar"
        aria-label="Ações para os clientes selecionados"
        data-active={isSelecting}
        inert={isSelecting ? undefined : true}
        className={cn(layerClassName, "h-9")}
      >
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Limpar seleção"
          className="text-muted-foreground hover:text-foreground"
          onClick={onClearSelection}
        >
          <XIcon />
        </Button>
        <span
          className="min-w-0 flex-1 truncate text-sm text-muted-foreground"
          aria-live="polite"
        >
          <span className="font-medium text-foreground tabular-nums">
            {selectedCount}
          </span>{" "}
          {selectedCount === 1 ? "selecionado" : "selecionados"}
        </span>
        <Button variant="destructive" size="sm" onClick={onDeleteSelected}>
          Excluir
        </Button>
      </div>
    </div>
  )
}

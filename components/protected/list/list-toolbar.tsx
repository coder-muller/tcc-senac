"use client"

import { useCallback, useEffect, useRef, type ReactNode } from "react"
import { useHotkey } from "@/hooks/use-hotkey"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { HugeiconsIcon } from "@hugeicons/react"
import { SearchIcon, Cancel01Icon } from "@hugeicons/core-free-icons"

// Both layers share one grid cell, so swapping them never moves the table.
// The hidden layer is inert and slides 4px while it fades; reduced motion
// keeps only the fade.
const layerClassName =
  "col-start-1 row-start-1 flex w-full items-center gap-2 transition-[opacity,translate] duration-150 ease-(--ease-out-strong) data-[active=false]:pointer-events-none data-[active=false]:-translate-y-1 data-[active=false]:opacity-0 motion-reduce:transition-opacity motion-reduce:data-[active=false]:translate-y-0"

type ListToolbarProps = {
  search: string
  onSearchChange: (value: string) => void
  placeholder: string
  searchLabel: string
  /** Anything that sits after the search: the filter menu, extra actions. */
  children?: ReactNode
  selectedCount: number
  selectionLabel: string
  /** Absent when nothing in the selection can be removed by the viewer. */
  onDeleteSelected?: () => void
  onClearSelection: () => void
  hotkeysEnabled: boolean
  deleteLabel?: string
  /** Extra actions on the selection, placed before the delete button. */
  selectionActions?: ReactNode
}

/**
 * The search-and-filter row every list shares. Selecting rows swaps
 * it for a selection toolbar in place, the way the customers page does.
 */
export function ListToolbar({
  search,
  onSearchChange,
  placeholder,
  searchLabel,
  children,
  selectedCount,
  selectionLabel,
  onDeleteSelected,
  onClearSelection,
  hotkeysEnabled,
  deleteLabel = "Excluir",
  selectionActions,
}: ListToolbarProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const isSelecting = selectedCount > 0

  const focusSearch = useCallback(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  // When the selection layer goes inert it drops whatever it was focusing
  // (the clear button, or "Excluir" after its dialog closes) onto the body.
  // Hand that focus to the search instead of losing it.
  const wasSelectingRef = useRef(isSelecting)

  useEffect(() => {
    const wasSelecting = wasSelectingRef.current
    wasSelectingRef.current = isSelecting

    if (
      wasSelecting &&
      !isSelecting &&
      document.activeElement === document.body
    ) {
      inputRef.current?.focus()
    }
  }, [isSelecting])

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
            <HugeiconsIcon icon={SearchIcon} strokeWidth={2} />
          </InputGroupAddon>
          <InputGroupInput
            ref={inputRef}
            placeholder={placeholder}
            aria-label={searchLabel}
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

        {children}
      </div>

      <div
        role="toolbar"
        aria-label={selectionLabel}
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
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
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
        {selectionActions}
        {onDeleteSelected ? (
          <Button variant="destructive" size="sm" onClick={onDeleteSelected}>
            {deleteLabel}
          </Button>
        ) : null}
      </div>
    </div>
  )
}

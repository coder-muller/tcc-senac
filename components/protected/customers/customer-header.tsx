"use client"

import type { CSSProperties } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import type { Customer } from "@/lib/db/schema"
import { Button } from "@/components/ui/button"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { HugeiconsIcon } from "@hugeicons/react"
import { EditIcon } from "@hugeicons/core-free-icons"

function hueFromName(name: string) {
  let hash = 0

  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) % 360
  }

  return hash
}

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)

  if (parts.length === 0) return "?"

  const first = parts[0]!.charAt(0)
  const last = parts.length > 1 ? parts[parts.length - 1]!.charAt(0) : ""

  return `${first}${last}`.toUpperCase()
}

function CustomerAvatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      style={{ "--avatar-hue": hueFromName(name) } as CSSProperties}
      className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[oklch(0.945_0.035_var(--avatar-hue))] font-heading text-sm font-semibold tracking-tight text-[oklch(0.43_0.09_var(--avatar-hue))] ring-1 ring-black/[0.04] select-none ring-inset md:size-12 dark:bg-[oklch(0.32_0.045_var(--avatar-hue))] dark:text-[oklch(0.87_0.06_var(--avatar-hue))] dark:ring-white/10"
    >
      {initialsFromName(name)}
    </span>
  )
}

function formatSince(value: Date) {
  if (Number.isNaN(value.getTime())) return null

  return format(value, "MMM 'de' yyyy", { locale: ptBR })
}

type CustomerHeaderProps = {
  customer: Customer
  canUpdate: boolean
  onEdit: () => void
}

export function CustomerHeader({
  customer,
  canUpdate,
  onEdit,
}: CustomerHeaderProps) {
  const since = formatSince(new Date(customer.createdAt))

  return (
    <header className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3.5">
        <CustomerAvatar name={customer.name} />
        <div className="flex min-w-0 flex-col">
          <h1 className="truncate font-heading text-2xl font-semibold tracking-tight">
            {customer.name}
          </h1>
          {since ? (
            <p className="text-sm text-muted-foreground">
              Cliente desde {since}
            </p>
          ) : null}
        </div>
      </div>
      {canUpdate ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={onEdit}
          aria-keyshortcuts="e"
        >
          <HugeiconsIcon
            icon={EditIcon}
            strokeWidth={2}
            data-icon="inline-start"
          />
          Editar
          <ShortcutKbd keys={["e"]} data-icon="inline-end" />
        </Button>
      ) : null}
    </header>
  )
}

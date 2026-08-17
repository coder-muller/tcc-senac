"use client"

import type { CSSProperties } from "react"
import { PencilIcon } from "lucide-react"

import type { Customer } from "@/lib/db/schema"
import { Button } from "@/components/ui/button"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"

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
      className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[oklch(0.945_0.035_var(--avatar-hue))] font-heading text-sm font-semibold tracking-tight text-[oklch(0.43_0.09_var(--avatar-hue))] ring-1 ring-black/[0.04] select-none ring-inset md:size-13 dark:bg-[oklch(0.32_0.045_var(--avatar-hue))] dark:text-[oklch(0.87_0.06_var(--avatar-hue))] dark:ring-white/10"
    >
      {initialsFromName(name)}
    </span>
  )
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
  return (
    <header className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3.5 md:gap-4">
        <CustomerAvatar name={customer.name} />
        <h1 className="truncate font-heading text-2xl font-semibold tracking-tight md:text-3xl">
          {customer.name}
        </h1>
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
          <PencilIcon data-icon="inline-start" />
          Editar
          <ShortcutKbd keys={["e"]} data-icon="inline-end" />
        </Button>
      ) : null}
    </header>
  )
}

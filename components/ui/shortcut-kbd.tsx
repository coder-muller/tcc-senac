"use client"

import type { ComponentProps } from "react"

import { useHasHydrated, useIsMac } from "@/hooks/use-is-mac"
import { cn } from "@/lib/utils"
import { Kbd, KbdGroup } from "@/components/ui/kbd"

type ShortcutKbdProps = ComponentProps<typeof KbdGroup> & {
  keys: string[]
  grouped?: boolean
}

function labelForKey(key: string, isMac: boolean) {
  switch (key) {
    case "mod":
      return isMac ? "⌘" : "Ctrl"
    case "enter":
      return "⏎"
    default:
      return key.length === 1 ? key.toUpperCase() : key
  }
}

function ShortcutKeys({ keys, isMac }: { keys: string[]; isMac: boolean }) {
  return keys.map((key) => (
    <Kbd
      key={key}
      className="in-data-[slot=button]:bg-background/20 in-data-[slot=button]:text-current"
    >
      {labelForKey(key, isMac)}
    </Kbd>
  ))
}

export function ShortcutKbd({
  keys,
  className,
  grouped = true,
  ...props
}: ShortcutKbdProps) {
  const isMac = useIsMac()
  const hasHydrated = useHasHydrated()

  if (!hasHydrated) {
    return null
  }

  const shortcutKeys = <ShortcutKeys keys={keys} isMac={isMac} />

  if (!grouped) {
    return (
      <span className={cn("hidden md:contents", className)}>
        {shortcutKeys}
      </span>
    )
  }

  return (
    <KbdGroup
      aria-hidden="true"
      className={cn("hidden md:inline-flex", className)}
      {...props}
    >
      {shortcutKeys}
    </KbdGroup>
  )
}

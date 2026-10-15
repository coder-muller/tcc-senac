"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ComputerIcon, Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons"
import { useTheme } from "next-themes"

const OPTIONS = [
  { value: "system", label: "Sistema", icon: ComputerIcon },
  { value: "light", label: "Claro", icon: Sun03Icon },
  { value: "dark", label: "Escuro", icon: Moon02Icon },
] as const

const noop = () => () => {}

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme()

  /** The server has no theme to render, so nothing is checked until the client
   *  takes over — otherwise the first paint marks the wrong pill. */
  const hydrated = React.useSyncExternalStore(
    noop,
    () => true,
    () => false
  )

  return (
    <div
      role="radiogroup"
      aria-label="Tema"
      className="flex items-center gap-0.5 rounded-4xl bg-muted p-0.5"
    >
      {OPTIONS.map((option) => {
        const checked = hydrated && theme === option.value

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={option.label}
            onClick={(event) => {
              event.stopPropagation()
              setTheme(option.value)
            }}
            data-checked={checked || undefined}
            className="flex size-6 items-center justify-center rounded-4xl text-muted-foreground transition-colors duration-150 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 data-checked:bg-background data-checked:text-foreground data-checked:shadow-xs data-checked:ring-1 data-checked:ring-border"
          >
            <HugeiconsIcon
              icon={option.icon}
              strokeWidth={2}
              className="size-3.5"
            />
          </button>
        )
      })}
    </div>
  )
}

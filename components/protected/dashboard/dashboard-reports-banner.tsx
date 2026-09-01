"use client"

import { useSyncExternalStore } from "react"
import Link from "next/link"
import { ArrowRightIcon, ChartLineIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

const DISMISSED_KEY = "moment:dashboard-reports-banner"

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

function readDismissed() {
  try {
    return window.localStorage.getItem(DISMISSED_KEY) === "dismissed"
  } catch {
    return false
  }
}

/** The server cannot know what this browser dismissed, so it renders nothing. */
function readDismissedOnServer() {
  return true
}

export function DashboardReportsBanner() {
  const dismissed = useSyncExternalStore(
    subscribe,
    readDismissed,
    readDismissedOnServer
  )

  if (dismissed) {
    return null
  }

  function dismiss() {
    try {
      window.localStorage.setItem(DISMISSED_KEY, "dismissed")
    } catch {
      // A blocked storage only costs the user seeing the hint again.
    }

    for (const listener of listeners) {
      listener()
    }
  }

  return (
    <div className="relative flex animate-in items-center gap-3 overflow-hidden rounded-xl border bg-card px-4 py-3 duration-200 fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,color-mix(in_oklch,var(--foreground)_9%,transparent)_0%,color-mix(in_oklch,var(--foreground)_3%,transparent)_35%,transparent_70%)]"
      />
      <span
        aria-hidden
        className="relative flex size-9 shrink-0 items-center justify-center rounded-lg bg-background/70 text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]"
      >
        <ChartLineIcon className="size-4" />
      </span>
      <div className="relative flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
        <p className="text-sm font-medium">Procurando os números?</p>
        <p className="text-sm text-pretty text-muted-foreground">
          Faturamento, despesas e recebimentos ficam em Relatórios.
        </p>
      </div>
      <Button
        size="sm"
        variant="outline"
        nativeButton={false}
        className="relative shrink-0"
        render={<Link href="/reports" />}
      >
        Ver relatórios
        <ArrowRightIcon data-icon="inline-end" />
      </Button>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        onClick={dismiss}
        aria-label="Dispensar aviso sobre relatórios"
        className="relative shrink-0 text-muted-foreground"
      >
        <XIcon />
      </Button>
    </div>
  )
}

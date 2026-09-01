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
    // A muted wash rather than a solid block: this is an aside about where the
    // numbers live, and it sits above the data it must not outshout.
    <div className="flex animate-in items-center gap-3 rounded-xl bg-muted-foreground/10 px-4 py-3 duration-200 fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none">
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-background/60 text-muted-foreground"
      >
        <ChartLineIcon className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
        <p className="text-sm font-medium">Procurando os números?</p>
        <p className="text-sm text-pretty text-muted-foreground">
          Faturamento, despesas e recebimentos ficam em Relatórios.
        </p>
      </div>
      <Button
        size="sm"
        variant="outline"
        nativeButton={false}
        className="shrink-0"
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
        className="shrink-0 text-muted-foreground"
      >
        <XIcon />
      </Button>
    </div>
  )
}

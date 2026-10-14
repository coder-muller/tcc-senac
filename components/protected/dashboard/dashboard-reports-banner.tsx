"use client"

import { useSyncExternalStore } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight01Icon,
  ChartIcon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons"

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
    // A monochrome card: neutral tile, quiet copy, and the action as a
    // link, so the row never squeezes a button beside the copy on phones.
    <div className="group flex animate-in flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs duration-200 fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none sm:flex-row sm:items-center sm:gap-4 sm:py-3.5">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground"
        >
          <HugeiconsIcon icon={ChartIcon} strokeWidth={2} className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-balance">
            Procurando os números?
          </p>
          <p className="text-sm text-pretty text-muted-foreground">
            Faturamento, despesas e recebimentos ficam em Relatórios.
          </p>
        </div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={dismiss}
          aria-label="Dispensar aviso sobre relatórios"
          className="-mt-2 -mr-2 shrink-0 text-muted-foreground sm:hidden"
        >
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
        </Button>
      </div>
      <div className="flex items-center gap-1 pl-13 sm:pl-0">
        <Link
          href="/reports"
          className="inline-flex items-center gap-1 rounded-md py-1 text-sm font-medium text-foreground outline-none hover:underline hover:underline-offset-4 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Ver relatórios
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            strokeWidth={2}
            className="size-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          onClick={dismiss}
          aria-label="Dispensar aviso sobre relatórios"
          className="hidden shrink-0 text-muted-foreground hover:text-foreground sm:inline-flex"
        >
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
        </Button>
      </div>
    </div>
  )
}

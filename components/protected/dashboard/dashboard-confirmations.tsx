"use client"

import { useState } from "react"
import { format } from "date-fns"

import type { ConfirmationRow } from "@/hooks/use-confirmations"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Spinner } from "@/components/ui/spinner"
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon"

import { collapsiblePanelClassName } from "./dashboard-collapsible"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Tick02Icon,
  ArrowDown01Icon,
  UndoIcon,
} from "@hugeicons/core-free-icons"

const STORAGE_KEY = "moment:confirmations-open"

const headerClassName =
  "flex w-full cursor-pointer items-center gap-2 rounded-xl px-4 py-3.5 text-left transition-colors duration-150 ease-out-strong outline-none select-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-muted/60"

/**
 * The section opens on its own while someone still owes an answer, and the
 * user's own choice outranks that for the rest of the browser.
 */
function useSectionOpen(hasPending: boolean) {
  const [open, setOpen] = useState(() => {
    if (typeof window === "undefined") return hasPending

    try {
      const stored = window.localStorage.getItem(STORAGE_KEY)

      if (stored === "open" || stored === "closed") {
        return stored === "open"
      }
    } catch {
      // Private mode or blocked storage: the default stands.
    }

    return hasPending
  })

  function change(next: boolean) {
    setOpen(next)

    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "open" : "closed")
    } catch {
      // Best effort; the section still works without the memory.
    }
  }

  return [open, change] as const
}

function pendingLabel(pending: number, total: number) {
  if (total === 0) return null
  if (pending === 0) return "Tudo confirmado"

  return pending === 1 ? "1 pendente" : `${pending} pendentes`
}

type ConfirmationRowItemProps = {
  row: ConfirmationRow
  canUpdate: boolean
  isToggling: boolean
  onToggleConfirmed: (eventId: string, confirmed: boolean) => Promise<void>
}

function ConfirmationRowItem({
  row,
  canUpdate,
  isToggling,
  onToggleConfirmed,
}: ConfirmationRowItemProps) {
  const confirmed = row.confirmedAt !== null
  const timeLabel = row.allDay ? "Dia" : format(row.start, "HH:mm")

  const tile = (
    <li className="flex min-h-11 items-center gap-3 rounded-md bg-muted/50 px-3 py-2 transition-colors duration-150 ease-out-strong hover:bg-muted">
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
        {timeLabel}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm font-medium">
        {row.customerName}
      </span>
      {confirmed ? (
        <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
          <HugeiconsIcon
            icon={Tick02Icon}
            strokeWidth={2}
            aria-hidden
            className="size-3.5"
          />
          Confirmado
        </span>
      ) : row.whatsAppHref ? (
        <Button
          render={
            <a
              href={row.whatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
            />
          }
          size="sm"
          variant="outline"
          className="shrink-0 bg-background"
        >
          <WhatsAppIcon data-icon="inline-start" className="size-3.5" />
          Enviar
        </Button>
      ) : (
        <Tooltip>
          <TooltipTrigger
            render={<span tabIndex={0} className="shrink-0" />}
            aria-label={
              row.ended
                ? "Este horário já passou"
                : row.phone
                  ? "Telefone do cliente em formato inválido"
                  : "Cliente sem telefone cadastrado"
            }
          >
            <Button
              size="sm"
              variant="outline"
              disabled
              tabIndex={-1}
              className="bg-background"
            >
              <WhatsAppIcon data-icon="inline-start" className="size-3.5" />
              Enviar
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {row.ended
              ? "Este horário já passou, e o link só diria isso ao cliente."
              : row.phone
                ? "O telefone deste cliente está em um formato que não dá para abrir no WhatsApp."
                : "Este cliente não tem telefone para ser contactado."}
          </TooltipContent>
        </Tooltip>
      )}
    </li>
  )

  // The client who answers by phone instead of by link gets marked here,
  // where the question is being asked.
  if (!canUpdate) {
    return tile
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger render={tile} />
      <ContextMenuContent>
        <ContextMenuGroup>
          <ContextMenuItem
            disabled={isToggling}
            onClick={() => {
              void onToggleConfirmed(row.eventId, !confirmed)
            }}
          >
            {isToggling ? (
              <Spinner />
            ) : confirmed ? (
              <HugeiconsIcon icon={UndoIcon} strokeWidth={2} />
            ) : (
              <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} />
            )}
            {confirmed ? "Desfazer confirmação" : "Marcar como confirmado"}
          </ContextMenuItem>
        </ContextMenuGroup>
      </ContextMenuContent>
    </ContextMenu>
  )
}

type DashboardConfirmationsProps = {
  rows: ConfirmationRow[]
  canUpdate: boolean
  confirmingEventId: string | null
  onToggleConfirmed: (eventId: string, confirmed: boolean) => Promise<void>
}

export function DashboardConfirmations({
  rows,
  canUpdate,
  confirmingEventId,
  onToggleConfirmed,
}: DashboardConfirmationsProps) {
  const pending = rows.filter((row) => row.confirmedAt === null).length
  const [open, setOpen] = useSectionOpen(pending > 0)
  const summary = pendingLabel(pending, rows.length)

  return (
    <section
      aria-labelledby="dashboard-confirmations-title"
      className="rounded-xl border bg-card shadow-xs"
    >
      <Collapsible
        open={open}
        onOpenChange={setOpen}
        className="group/confirmations"
      >
        <CollapsibleTrigger className={headerClassName}>
          <h2
            id="dashboard-confirmations-title"
            className="font-heading text-base font-medium"
          >
            Confirmações de hoje
          </h2>
          <span className="ml-auto flex items-center gap-2">
            {summary ? (
              <span
                className={cn(
                  "text-xs tabular-nums",
                  pending > 0 ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {summary}
              </span>
            ) : null}
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              strokeWidth={2}
              aria-hidden
              className="size-4 text-muted-foreground transition-transform duration-200 ease-out-strong group-data-open/confirmations:rotate-180 motion-reduce:transition-none"
            />
          </span>
        </CollapsibleTrigger>
        <CollapsibleContent className={collapsiblePanelClassName}>
          {/* A wide screen gets more columns, not longer rows. Each one is a
              tile of its own, so the column boundary is visible without a
              divider that would have to move with the breakpoint. */}
          <ul className="grid grid-cols-1 gap-2 border-t p-2 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((row) => (
              <ConfirmationRowItem
                key={row.eventId}
                row={row}
                canUpdate={canUpdate}
                isToggling={confirmingEventId === row.eventId}
                onToggleConfirmed={onToggleConfirmed}
              />
            ))}
          </ul>
        </CollapsibleContent>
      </Collapsible>
    </section>
  )
}

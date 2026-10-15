"use client"

import { format } from "date-fns"

import type { ConfirmationRow } from "@/hooks/use-confirmations"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon"
import { HugeiconsIcon } from "@hugeicons/react"
import { Tick02Icon } from "@hugeicons/core-free-icons"

/** Contextual icon swap: both glyphs stay mounted and cross-fade. */
const glyphTransition =
  "transition-[opacity,scale,filter] duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-opacity"

function summary(confirmed: number, total: number) {
  if (confirmed === total) return "Tudo confirmado"

  return `${confirmed} de ${total}`
}

/**
 * The answer, drawn the way the calendar draws it: a dashed ring while the
 * customer owes one, a filled check once they've given it.
 */
function StatusGlyph({ confirmed }: { confirmed: boolean }) {
  return (
    <span aria-hidden className="relative grid size-5 place-items-center">
      <span
        className={cn(
          glyphTransition,
          "absolute size-4 rounded-full border-[1.5px] border-dashed border-muted-foreground/50",
          confirmed && "scale-25 opacity-0 blur-[4px]"
        )}
      />
      <span
        className={cn(
          glyphTransition,
          "absolute grid size-5 place-items-center rounded-full bg-brand text-brand-foreground",
          !confirmed && "scale-25 opacity-0 blur-[4px]"
        )}
      >
        <HugeiconsIcon icon={Tick02Icon} strokeWidth={2.5} className="size-3" />
      </span>
    </span>
  )
}

function unavailableReason(row: ConfirmationRow) {
  if (row.ended) return "Este horário já passou, e o link só diria isso."
  if (row.phone) return "O telefone deste cliente não abre no WhatsApp."

  return "Este cliente não tem telefone cadastrado."
}

type RowProps = {
  row: ConfirmationRow
  canUpdate: boolean
  isToggling: boolean
  onToggleConfirmed: (eventId: string, confirmed: boolean) => Promise<void>
}

function ConfirmationItem({
  row,
  canUpdate,
  isToggling,
  onToggleConfirmed,
}: RowProps) {
  const confirmed = row.confirmedAt !== null
  const timeLabel = row.allDay ? "Dia" : format(row.start, "HH:mm")

  return (
    <li className="flex min-h-12 items-center gap-3 px-2">
      {/* Someone who answers by phone gets marked here, by hand. */}
      {canUpdate ? (
        <button
          type="button"
          disabled={isToggling}
          aria-pressed={confirmed}
          aria-label={
            confirmed
              ? `Desfazer confirmação de ${row.customerName}`
              : `Marcar ${row.customerName} como confirmado`
          }
          onClick={() => {
            void onToggleConfirmed(row.eventId, !confirmed).catch(() => {})
          }}
          className="-m-1.5 grid size-8 shrink-0 place-items-center rounded-full transition-[scale,background-color] duration-150 ease-out outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 enabled:active:scale-[0.96]"
        >
          {isToggling ? (
            <Spinner className="size-4" />
          ) : (
            <StatusGlyph confirmed={confirmed} />
          )}
        </button>
      ) : (
        <span className="-m-1.5 grid size-8 shrink-0 place-items-center">
          <StatusGlyph confirmed={confirmed} />
        </span>
      )}

      <span className="w-10 shrink-0 text-xs text-muted-foreground tabular-nums">
        {timeLabel}
      </span>
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-sm transition-colors duration-150 ease-out",
          confirmed ? "text-muted-foreground" : "font-medium"
        )}
      >
        {row.customerName}
      </span>

      {confirmed ? null : row.whatsAppHref ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                render={
                  <a
                    href={row.whatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
                nativeButton={false}
                size="icon-sm"
                variant="ghost"
                aria-label={`Pedir confirmação a ${row.customerName} pelo WhatsApp`}
                className="shrink-0 text-muted-foreground hover:text-foreground"
              />
            }
          >
            <WhatsAppIcon />
          </TooltipTrigger>
          <TooltipContent>Pedir confirmação pelo WhatsApp</TooltipContent>
        </Tooltip>
      ) : (
        <Tooltip>
          <TooltipTrigger
            render={<span tabIndex={0} className="shrink-0 rounded-md" />}
            aria-label={unavailableReason(row)}
          >
            <Button
              size="icon-sm"
              variant="ghost"
              disabled
              tabIndex={-1}
              className="text-muted-foreground"
            >
              <WhatsAppIcon />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{unavailableReason(row)}</TooltipContent>
        </Tooltip>
      )}
    </li>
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
  const confirmedCount = rows.filter((row) => row.confirmedAt !== null).length
  // Who still owes an answer comes first; the answered settle underneath.
  const ordered = [
    ...rows.filter((row) => row.confirmedAt === null),
    ...rows.filter((row) => row.confirmedAt !== null),
  ]

  return (
    <section
      aria-labelledby="dashboard-confirmations-title"
      className="flex flex-col gap-4 rounded-2xl border bg-card px-2 py-4 shadow-xs sm:px-3 sm:py-5"
    >
      <div className="flex flex-col gap-3 px-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2
            id="dashboard-confirmations-title"
            className="font-heading text-lg font-semibold tracking-tight"
          >
            Confirmações
          </h2>
          <span className="text-sm text-muted-foreground tabular-nums">
            {summary(confirmedCount, rows.length)}
          </span>
        </div>
        {/* One notch per customer, filled as they answer: the same reading
            as the day bar above, at a glance. */}
        <div
          role="img"
          aria-label={`${confirmedCount} de ${rows.length} confirmados`}
          className="flex gap-1"
        >
          {rows.map((row, index) => (
            <span
              key={row.eventId}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors duration-300 ease-out",
                index < confirmedCount ? "bg-brand" : "bg-muted"
              )}
            />
          ))}
        </div>
      </div>

      <ul className="flex flex-col">
        {ordered.map((row) => (
          <ConfirmationItem
            key={row.eventId}
            row={row}
            canUpdate={canUpdate}
            isToggling={confirmingEventId === row.eventId}
            onToggleConfirmed={onToggleConfirmed}
          />
        ))}
      </ul>
    </section>
  )
}

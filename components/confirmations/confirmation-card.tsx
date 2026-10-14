"use client"

import { useState } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { confirmEventByToken } from "@/server/confirmations/confirm-event-by-token"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { toWallClock } from "@/lib/timezone"
import { HugeiconsIcon } from "@hugeicons/react"
import { Tick02Icon } from "@hugeicons/core-free-icons"

function capitalize(value: string) {
  return value.charAt(0).toLocaleUpperCase("pt-BR") + value.slice(1)
}

/**
 * Rendered first on a server in UTC, then in whatever browser the client
 * has, so both read the hour the way the calendar booked it.
 */
export function formatConfirmationDay(date: Date) {
  return capitalize(
    format(toWallClock(date), "EEEE, d 'de' MMMM", { locale: ptBR })
  )
}

export function formatConfirmationTime(date: Date) {
  return format(toWallClock(date), "HH:mm")
}

export function ConfirmedState({
  start,
  allDay,
}: {
  start: Date
  allDay: boolean
}) {
  return (
    <div className="ease-out-quart flex animate-in flex-col items-center gap-6 duration-400 zoom-in-95 fade-in motion-reduce:animate-none">
      <span
        aria-hidden
        className="flex size-12 items-center justify-center rounded-full bg-foreground text-background"
      >
        <HugeiconsIcon icon={Tick02Icon} className="size-5" strokeWidth={2.5} />
      </span>
      <div className="space-y-2 text-center">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Horário confirmado
        </h1>
        <p className="text-sm text-muted-foreground">
          {formatConfirmationDay(start)}
          {allDay ? "" : ` às ${formatConfirmationTime(start)}`}
        </p>
      </div>
      <p className="text-sm text-muted-foreground">
        Você já pode fechar esta página.
      </p>
    </div>
  )
}

type ConfirmationCardProps = {
  token: string
  customerFirstName: string | null
  start: Date
  allDay: boolean
}

export function ConfirmationCard({
  token,
  customerFirstName,
  start,
  allDay,
}: ConfirmationCardProps) {
  const [confirmedAt, setConfirmedAt] = useState<Date | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirm() {
    setIsPending(true)
    setError(null)

    // A dropped connection rejects instead of answering, and the button must
    // come back for the client to try again.
    const response = await confirmEventByToken({ token }).catch(() => ({
      error: "Não foi possível confirmar agora. Tente de novo.",
    }))

    if ("error" in response) {
      setError(response.error)
      setIsPending(false)
      return
    }

    setConfirmedAt(new Date(response.data.confirmedAt))
  }

  if (confirmedAt) {
    return <ConfirmedState start={start} allDay={allDay} />
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2 text-center">
        {customerFirstName ? (
          <p className="text-sm text-muted-foreground">
            Oi, {customerFirstName}!
          </p>
        ) : null}
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
          {formatConfirmationDay(start)}
        </h1>
        {allDay ? (
          <p className="text-sm text-muted-foreground">O dia todo</p>
        ) : (
          <p className="font-heading text-4xl font-semibold tracking-tight tabular-nums">
            {formatConfirmationTime(start)}
          </p>
        )}
      </div>

      <div className="space-y-3">
        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={isPending}
          onClick={() => {
            void confirm()
          }}
        >
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {isPending ? "Confirmando..." : "Confirmar presença"}
        </Button>
        <p
          aria-live="polite"
          className="min-h-4 text-center text-xs text-muted-foreground"
        >
          {error ?? "Confirme para avisar que você virá."}
        </p>
      </div>
    </div>
  )
}

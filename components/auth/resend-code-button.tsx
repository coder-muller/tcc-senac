"use client"

import * as React from "react"

import { OTP_RESEND_COOLDOWN_SECONDS } from "@/lib/auth/credential-schemas"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

type ResendCodeButtonProps = {
  /** `"rate-limited"` starts the cooldown without a new code having been sent. */
  onResend: () => Promise<boolean | "rate-limited">
  cooldownSeconds?: number
  startCoolingDown?: boolean
  className?: string
}

function formatRemaining(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`
}

function ResendCodeButton({
  onResend,
  cooldownSeconds = OTP_RESEND_COOLDOWN_SECONDS,
  startCoolingDown = true,
  className,
}: ResendCodeButtonProps) {
  const [remaining, setRemaining] = React.useState(
    startCoolingDown ? cooldownSeconds : 0
  )
  // Bumped on every (re)start so the ticking effect re-arms.
  const [cycle, setCycle] = React.useState(startCoolingDown ? 1 : 0)
  const [sending, setSending] = React.useState(false)
  const [ready, setReady] = React.useState(false)

  React.useEffect(() => {
    if (cycle === 0) return
    // Wall-clock based so background tabs don't drift.
    const endsAt = Date.now() + cooldownSeconds * 1000
    const interval = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))
      setRemaining(left)
      if (left === 0) {
        window.clearInterval(interval)
        setReady(true)
      }
    }, 250)
    return () => window.clearInterval(interval)
  }, [cycle, cooldownSeconds])

  async function handleClick() {
    if (sending || remaining > 0) return
    setSending(true)
    try {
      const sent = await onResend()
      if (sent) {
        setReady(false)
        setRemaining(cooldownSeconds)
        setCycle((current) => current + 1)
      }
    } catch {
      // The caller reports failures; the button simply becomes available again.
    } finally {
      setSending(false)
    }
  }

  const cooling = remaining > 0

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={cooling || sending}
        onClick={handleClick}
        className={cn(
          "text-muted-foreground hover:text-foreground disabled:opacity-100",
          cooling && "disabled:text-muted-foreground/70",
          className
        )}
      >
        {sending ? (
          <>
            <Spinner aria-label="Enviando código" />
            Reenviando…
          </>
        ) : cooling ? (
          <>
            Reenviar em{" "}
            <span className="inline-block min-w-[3ch] text-left tabular-nums">
              {formatRemaining(remaining)}
            </span>
          </>
        ) : (
          "Reenviar código"
        )}
      </Button>
      <span aria-live="polite" className="sr-only">
        {ready && !cooling ? "Você já pode reenviar o código." : ""}
      </span>
    </>
  )
}

export { ResendCodeButton }
export type { ResendCodeButtonProps }

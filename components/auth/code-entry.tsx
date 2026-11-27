"use client"

import { useEffect, useRef, useState } from "react"

import { OtpCodeField } from "@/components/auth/otp-code-field"
import { OtpStatus } from "@/components/auth/otp-status"
import { ResendCodeButton } from "@/components/auth/resend-code-button"
import { Label } from "@/components/ui/label"
import { authErrorMessage } from "@/lib/auth/error-messages"

type AuthResult = {
  error: {
    code?: string | null
    message?: string | null
    status?: number
  } | null
}

const VERIFY_FALLBACK = "Não foi possível verificar o código. Tente novamente."

/**
 * Six-digit code, auto-submitted on the last digit. On failure the code is
 * cleared (so it can be retyped), the field shakes and the reason shows below.
 * On success the field stays disabled while the caller navigates.
 */
export function CodeEntry({
  id,
  submit,
  onSuccess,
  onResend,
  startCoolingDown = true,
  initialError = null,
}: {
  id: string
  submit: (code: string) => Promise<AuthResult>
  onSuccess: (code: string) => void
  onResend: () => Promise<boolean | "rate-limited">
  startCoolingDown?: boolean
  initialError?: string | null
}) {
  const [value, setValue] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(initialError)
  const [errorCount, setErrorCount] = useState(0)
  const pendingRef = useRef(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const statusId = `${id}-status`

  async function handleComplete(code: string) {
    if (pendingRef.current) return
    pendingRef.current = true
    setPending(true)
    setError(null)

    let message: string | null = null

    try {
      const { error: authError } = await submit(code)
      if (authError) message = authErrorMessage(authError, VERIFY_FALLBACK)
    } catch {
      message = "Não foi possível verificar o código. Verifique sua conexão."
    }

    if (message === null) {
      onSuccess(code)
      return
    }

    pendingRef.current = false
    setPending(false)
    setValue("")
    setError(message)
    setErrorCount((count) => count + 1)
  }

  // Refocus once the field is enabled again (disabled inputs drop focus).
  useEffect(() => {
    if (errorCount === 0) return
    wrapperRef.current?.querySelector("input")?.focus()
  }, [errorCount])

  async function handleResend() {
    const result = await onResend()
    if (result === true) {
      setError(null)
      setValue("")
    }
    return result
  }

  return (
    <div className="flex flex-col gap-2">
      <div ref={wrapperRef} className="flex flex-col gap-3">
        <Label htmlFor={id} className="sr-only">
          Código de 6 dígitos
        </Label>
        <OtpCodeField
          id={id}
          autoFocus
          value={value}
          onChange={(next) => {
            setValue(next)
            if (error) setError(null)
          }}
          onComplete={handleComplete}
          disabled={pending}
          invalid={error !== null}
          aria-describedby={statusId}
        />
        <OtpStatus id={statusId} pending={pending} error={error} />
      </div>
      <div className="flex justify-center">
        <ResendCodeButton
          onResend={handleResend}
          startCoolingDown={startCoolingDown}
        />
      </div>
    </div>
  )
}

"use client"

import * as React from "react"
import { REGEXP_ONLY_DIGITS } from "input-otp"
import { useAnimate, useReducedMotion } from "motion/react"

import { OTP_LENGTH } from "@/lib/auth/credential-schemas"
import { cn } from "@/lib/utils"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp"

type OtpCodeFieldProps = {
  id?: string
  value: string
  onChange: (value: string) => void
  onComplete?: (value: string) => void
  disabled?: boolean
  invalid?: boolean
  autoFocus?: boolean
  "aria-describedby"?: string
  className?: string
}

const HALF = OTP_LENGTH / 2
const FIRST_GROUP = Array.from({ length: HALF }, (_, i) => i)
const SECOND_GROUP = Array.from(
  { length: OTP_LENGTH - HALF },
  (_, i) => i + HALF
)

const SLOT_CLASS = "h-12 w-10 font-mono text-lg tabular-nums md:text-lg sm:w-11"

function OtpCodeField({
  id,
  value,
  onChange,
  onComplete,
  disabled,
  invalid,
  autoFocus,
  "aria-describedby": describedBy,
  className,
}: OtpCodeFieldProps) {
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const reduceMotion = useReducedMotion()

  // Shake each time `invalid` turns true. Reduced motion keeps the red state only.
  React.useEffect(() => {
    if (!invalid || reduceMotion || !scope.current) return
    const controls = animate(
      scope.current,
      { x: [0, -6, 5, -3, 2, 0] },
      { duration: 0.3, ease: "easeOut" }
    )
    return () => controls.stop()
  }, [invalid, reduceMotion, animate, scope])

  return (
    <div ref={scope} className={cn("flex justify-center", className)}>
      <InputOTP
        id={id}
        maxLength={OTP_LENGTH}
        pattern={REGEXP_ONLY_DIGITS}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus={autoFocus}
        disabled={disabled}
        value={value}
        onChange={onChange}
        onComplete={onComplete}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
      >
        <InputOTPGroup>
          {FIRST_GROUP.map((index) => (
            <InputOTPSlot
              key={index}
              index={index}
              aria-invalid={invalid || undefined}
              className={SLOT_CLASS}
            />
          ))}
        </InputOTPGroup>
        <InputOTPSeparator />
        <InputOTPGroup>
          {SECOND_GROUP.map((index) => (
            <InputOTPSlot
              key={index}
              index={index}
              aria-invalid={invalid || undefined}
              className={SLOT_CLASS}
            />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </div>
  )
}

export { OtpCodeField }
export type { OtpCodeFieldProps }

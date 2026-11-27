"use client"

import { AuthLink } from "@/components/auth/auth-link"
import { CodeEntry } from "@/components/auth/code-entry"
import { authHref } from "@/components/auth/safe-next"
import { runResend } from "@/components/auth/run-resend"
import { useFinishSignIn } from "@/components/auth/use-finish-sign-in"
import { authClient } from "@/lib/auth/client"

export function VerifyEmailForm({
  email,
  next,
  sent,
}: {
  email: string
  next: string | null
  sent: boolean
}) {
  const finish = useFinishSignIn(next)

  return (
    <div className="flex flex-col gap-6">
      <CodeEntry
        id="verify-email-code"
        startCoolingDown={sent}
        submit={(otp) => authClient.emailOtp.verifyEmail({ email, otp })}
        onSuccess={finish}
        onResend={() =>
          runResend(() =>
            authClient.emailOtp.sendVerificationOtp({
              email,
              type: "email-verification",
            })
          )
        }
      />

      <div className="flex flex-col gap-2 text-center text-sm text-muted-foreground">
        <p>Não chegou? Confira a caixa de spam.</p>
        <p>
          <AuthLink href={authHref("/sign-up", { next })}>
            Usar outro email
          </AuthLink>
        </p>
      </div>
    </div>
  )
}

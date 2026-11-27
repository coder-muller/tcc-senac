"use client"

import { useState } from "react"
import { flushSync } from "react-dom"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { AuthFooter } from "@/components/auth/auth-shell"
import { AuthLink } from "@/components/auth/auth-link"
import { authHref } from "@/components/auth/safe-next"
import { SubmitButton } from "@/components/auth/submit-button"
import { TextField } from "@/components/auth/text-field"
import { FieldError, FieldGroup } from "@/components/ui/field"
import { authClient } from "@/lib/auth/client"
import { authErrorMessage } from "@/lib/auth/error-messages"
import { emailSchema } from "@/lib/auth/credential-schemas"

const forgotSchema = z.object({ email: emailSchema })

export function ForgotPasswordForm({
  next,
  initialEmail,
}: {
  next: string | null
  initialEmail: string | null
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<
    z.input<typeof forgotSchema>,
    unknown,
    z.output<typeof forgotSchema>
  >({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: initialEmail ?? "" },
  })
  const { errors } = form.formState

  async function onSubmit({ email }: z.output<typeof forgotSchema>) {
    setPending(true)
    setFormError(null)

    try {
      const { error } = await authClient.emailOtp.requestPasswordReset({
        email,
      })

      if (!error) {
        router.push(authHref("/reset-password", { email, next }))
        return
      }

      setFormError(
        authErrorMessage(
          error,
          "Não foi possível enviar o código. Tente novamente."
        )
      )
    } catch {
      setFormError("Não foi possível conectar. Tente novamente.")
    }

    flushSync(() => setPending(false))
    form.setFocus("email")
  }

  return (
    <div className="flex flex-col gap-6">
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-6"
      >
        <FieldGroup>
          <TextField
            id="forgot-email"
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoFocus
            disabled={pending}
            error={errors.email?.message}
            {...form.register("email")}
          />
          {formError ? <FieldError>{formError}</FieldError> : null}
        </FieldGroup>

        <SubmitButton pending={pending}>Enviar código</SubmitButton>
      </form>

      <AuthFooter>
        <AuthLink href={authHref("/sign-in", { next })}>
          Voltar para entrar
        </AuthLink>
      </AuthFooter>
    </div>
  )
}

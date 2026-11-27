"use client"

import { useState } from "react"
import { flushSync } from "react-dom"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import type { z } from "zod"

import { AuthDivider } from "@/components/auth/auth-divider"
import { AuthFooter, AuthTerms } from "@/components/auth/auth-shell"
import { AuthLink } from "@/components/auth/auth-link"
import { authHref, safeNextOrDefault } from "@/components/auth/safe-next"
import { SocialSignInButtons } from "@/components/auth/social-sign-in-buttons"
import { SubmitButton } from "@/components/auth/submit-button"
import { TextField } from "@/components/auth/text-field"
import { FieldError, FieldGroup } from "@/components/ui/field"
import { authClient } from "@/lib/auth/client"
import { authErrorMessage } from "@/lib/auth/error-messages"
import {
  PASSWORD_MIN_LENGTH,
  signUpSchema,
  type SignUpInput,
} from "@/lib/auth/credential-schemas"

export function SignUpForm({
  next,
  initialEmail,
}: {
  next: string | null
  initialEmail: string | null
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<SignUpInput, unknown, z.output<typeof signUpSchema>>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: initialEmail ?? "", password: "" },
  })
  const { errors } = form.formState

  async function onSubmit(values: z.output<typeof signUpSchema>) {
    setPending(true)
    setFormError(null)

    try {
      const { error } = await authClient.signUp.email(values)

      if (!error) {
        // An email already in use answers with a fake success, so this is the
        // same screen either way.
        router.push(
          authHref("/verify-email", { email: values.email, next, sent: true })
        )
        return
      }

      setFormError(
        authErrorMessage(
          error,
          "Não foi possível criar a conta. Tente novamente."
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
            id="sign-up-name"
            label="Nome"
            placeholder="Nome e sobrenome"
            autoComplete="name"
            autoFocus
            disabled={pending}
            error={errors.name?.message}
            {...form.register("name")}
          />
          <TextField
            id="sign-up-email"
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            disabled={pending}
            error={errors.email?.message}
            {...form.register("email")}
          />
          <TextField
            id="sign-up-password"
            label="Senha"
            password
            autoComplete="new-password"
            description={`Pelo menos ${PASSWORD_MIN_LENGTH} caracteres`}
            disabled={pending}
            error={errors.password?.message}
            {...form.register("password")}
          />
          {formError ? <FieldError>{formError}</FieldError> : null}
        </FieldGroup>

        <SubmitButton pending={pending}>Criar conta</SubmitButton>
      </form>

      <AuthDivider />
      <SocialSignInButtons callbackPath={safeNextOrDefault(next)} next={next} />

      <div className="flex flex-col gap-4">
        <AuthFooter>
          Já tem conta?{" "}
          <AuthLink href={authHref("/sign-in", { next })}>Entrar</AuthLink>
        </AuthFooter>
        <AuthTerms />
      </div>
    </div>
  )
}

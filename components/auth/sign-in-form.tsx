"use client"

import { useState } from "react"
import { flushSync } from "react-dom"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"

import { AuthDivider } from "@/components/auth/auth-divider"
import { AuthEmail, AuthFooter, AuthTerms } from "@/components/auth/auth-shell"
import { AuthLink } from "@/components/auth/auth-link"
import { CodeEntry } from "@/components/auth/code-entry"
import { authHref, safeNextOrDefault } from "@/components/auth/safe-next"
import { runResend } from "@/components/auth/run-resend"
import { SocialSignInButtons } from "@/components/auth/social-sign-in-buttons"
import {
  StepTransition,
  type StepDirection,
} from "@/components/auth/step-transition"
import { SubmitButton } from "@/components/auth/submit-button"
import { TextField } from "@/components/auth/text-field"
import { useFinishSignIn } from "@/components/auth/use-finish-sign-in"
import { Button } from "@/components/ui/button"
import { FieldError, FieldGroup } from "@/components/ui/field"
import { authClient } from "@/lib/auth/client"
import { authErrorMessage } from "@/lib/auth/error-messages"
import {
  emailSchema,
  signInSchema,
  type SignInInput,
} from "@/lib/auth/credential-schemas"
import { z } from "zod"

type Mode = "password" | "code-email" | "code-verify"

const codeEmailSchema = z.object({ email: emailSchema })
type CodeEmailInput = z.input<typeof codeEmailSchema>

const NETWORK_ERROR = "Não foi possível conectar. Tente novamente."

export function SignInForm({
  next,
  initialEmail,
}: {
  next: string | null
  initialEmail: string | null
}) {
  const [mode, setMode] = useState<Mode>("password")
  const [direction, setDirection] = useState<StepDirection>(1)
  const [email, setEmail] = useState(initialEmail ?? "")

  function go(target: Mode, dir: StepDirection) {
    setDirection(dir)
    setMode(target)
  }

  return (
    <div className="flex flex-col gap-6">
      <StepTransition stepKey={mode} direction={direction}>
        {mode === "password" ? (
          <PasswordStep
            next={next}
            email={email}
            onUseCode={(current) => {
              setEmail(current)
              go("code-email", 1)
            }}
          />
        ) : mode === "code-email" ? (
          <CodeEmailStep
            email={email}
            onBack={(current) => {
              setEmail(current)
              go("password", -1)
            }}
            onSent={(current) => {
              setEmail(current)
              go("code-verify", 1)
            }}
          />
        ) : (
          <CodeVerifyStep
            next={next}
            email={email}
            onChangeEmail={() => go("code-email", -1)}
            onBack={() => go("password", -1)}
          />
        )}
      </StepTransition>

      <AuthDivider />
      <SocialSignInButtons callbackPath={safeNextOrDefault(next)} next={next} />

      <div className="flex flex-col gap-4">
        <AuthFooter>
          Ainda não tem conta?{" "}
          <AuthLink href={authHref("/sign-up", { next })}>Criar conta</AuthLink>
        </AuthFooter>
        <AuthTerms />
      </div>
    </div>
  )
}

function PasswordStep({
  next,
  email,
  onUseCode,
}: {
  next: string | null
  email: string
  onUseCode: (email: string) => void
}) {
  const router = useRouter()
  const finish = useFinishSignIn(next)
  const [pending, setPending] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<SignInInput, unknown, z.output<typeof signInSchema>>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email, password: "" },
  })
  const { errors } = form.formState
  const currentEmail = useWatch({ control: form.control, name: "email" })

  async function onSubmit(values: z.output<typeof signInSchema>) {
    setPending(true)
    setFormError(null)
    let focusTarget: "email" | "password" = "email"

    try {
      const { error } = await authClient.signIn.email(values)

      if (!error) {
        finish()
        return
      }

      if (error.code === "EMAIL_NOT_VERIFIED") {
        router.push(
          authHref("/verify-email", { email: values.email, next, sent: true })
        )
        return
      }

      if (error.code === "INVALID_EMAIL_OR_PASSWORD") focusTarget = "password"
      setFormError(
        authErrorMessage(error, "Não foi possível entrar. Tente novamente.")
      )
    } catch {
      setFormError(NETWORK_ERROR)
    }

    flushSync(() => setPending(false))
    form.setFocus(focusTarget)
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-6"
    >
      <FieldGroup>
        <TextField
          id="sign-in-email"
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoFocus={!email}
          disabled={pending}
          error={errors.email?.message}
          {...form.register("email")}
        />
        <TextField
          id="sign-in-password"
          label="Senha"
          password
          autoComplete="current-password"
          autoFocus={Boolean(email)}
          disabled={pending}
          error={errors.password?.message}
          labelAction={
            <AuthLink
              href={authHref("/forgot-password", {
                email: currentEmail.trim() || null,
                next,
              })}
              className="text-xs font-normal text-muted-foreground"
            >
              Esqueci a senha
            </AuthLink>
          }
          {...form.register("password")}
        />
        {formError ? <FieldError>{formError}</FieldError> : null}
      </FieldGroup>

      <div className="flex flex-col gap-2">
        <SubmitButton pending={pending}>Entrar</SubmitButton>
        <Button
          type="button"
          variant="ghost"
          className="h-9 w-full text-muted-foreground hover:text-foreground"
          disabled={pending}
          onClick={() => onUseCode(form.getValues("email"))}
        >
          Receber um código por email
        </Button>
      </div>
    </form>
  )
}

function CodeEmailStep({
  email,
  onBack,
  onSent,
}: {
  email: string
  onBack: (email: string) => void
  onSent: (email: string) => void
}) {
  const [pending, setPending] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<
    CodeEmailInput,
    unknown,
    z.output<typeof codeEmailSchema>
  >({
    resolver: zodResolver(codeEmailSchema),
    defaultValues: { email },
  })
  const { errors } = form.formState

  async function onSubmit(values: z.output<typeof codeEmailSchema>) {
    setPending(true)
    setFormError(null)

    try {
      const { error } = await authClient.emailOtp.sendVerificationOtp({
        email: values.email,
        type: "sign-in",
      })

      if (!error) {
        onSent(values.email)
        return
      }

      setFormError(
        authErrorMessage(
          error,
          "Não foi possível enviar o código. Tente novamente."
        )
      )
    } catch {
      setFormError(NETWORK_ERROR)
    }

    flushSync(() => setPending(false))
    form.setFocus("email")
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-6"
    >
      <FieldGroup>
        <TextField
          id="sign-in-code-email"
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

      <div className="flex flex-col gap-2">
        <SubmitButton pending={pending}>Enviar código</SubmitButton>
        <Button
          type="button"
          variant="ghost"
          className="h-9 w-full text-muted-foreground hover:text-foreground"
          disabled={pending}
          onClick={() => onBack(form.getValues("email"))}
        >
          Entrar com senha
        </Button>
      </div>
    </form>
  )
}

function CodeVerifyStep({
  next,
  email,
  onChangeEmail,
  onBack,
}: {
  next: string | null
  email: string
  onChangeEmail: () => void
  onBack: () => void
}) {
  const finish = useFinishSignIn(next)

  return (
    <div className="flex flex-col gap-6">
      <p className="text-center text-sm text-pretty text-muted-foreground">
        Se houver uma conta com <AuthEmail>{email}</AuthEmail>, você receberá um
        código em instantes.{" "}
        <button
          type="button"
          onClick={onChangeEmail}
          className="rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          Trocar
        </button>
      </p>

      <CodeEntry
        id="sign-in-code"
        submit={(otp) => authClient.signIn.emailOtp({ email, otp })}
        onSuccess={finish}
        onResend={() =>
          runResend(() =>
            authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" })
          )
        }
      />

      <Button
        type="button"
        variant="ghost"
        className="h-9 w-full text-muted-foreground hover:text-foreground"
        onClick={onBack}
      >
        Entrar com senha
      </Button>
    </div>
  )
}

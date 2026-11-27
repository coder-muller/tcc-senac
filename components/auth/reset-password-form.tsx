"use client"

import { useState } from "react"
import { flushSync } from "react-dom"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import {
  AuthEmail,
  AuthFooter,
  AuthHeading,
} from "@/components/auth/auth-shell"
import { AuthLink } from "@/components/auth/auth-link"
import { CodeEntry } from "@/components/auth/code-entry"
import { authHref } from "@/components/auth/safe-next"
import { runResend } from "@/components/auth/run-resend"
import {
  StepTransition,
  type StepDirection,
} from "@/components/auth/step-transition"
import { SubmitButton } from "@/components/auth/submit-button"
import { TextField } from "@/components/auth/text-field"
import { Button } from "@/components/ui/button"
import { FieldError, FieldGroup } from "@/components/ui/field"
import { authClient } from "@/lib/auth/client"
import { authErrorMessage } from "@/lib/auth/error-messages"
import { passwordSchema } from "@/lib/auth/credential-schemas"

const CODE_FAILURES = new Set([
  "INVALID_OTP",
  "OTP_EXPIRED",
  "TOO_MANY_ATTEMPTS",
])

const newPasswordSchema = z
  .object({
    password: passwordSchema,
    confirm: z.string("Confirme a senha").min(1, "Confirme a senha"),
  })
  .refine((values) => values.password === values.confirm, {
    path: ["confirm"],
    message: "As senhas não coincidem",
  })

type NewPasswordInput = z.input<typeof newPasswordSchema>

type Step = "code" | "password"

export function ResetPasswordForm({
  email,
  next,
}: {
  email: string
  next: string | null
}) {
  const [step, setStep] = useState<Step>("code")
  const [direction, setDirection] = useState<StepDirection>(1)
  const [otp, setOtp] = useState("")
  // Kept here so the passwords survive a round trip to the code step.
  const [passwords, setPasswords] = useState<NewPasswordInput>({
    password: "",
    confirm: "",
  })
  const [codeError, setCodeError] = useState<string | null>(null)

  function go(target: Step, dir: StepDirection) {
    setDirection(dir)
    setStep(target)
  }

  return (
    <div className="flex flex-col gap-6">
      <StepTransition stepKey={step} direction={direction}>
        {step === "code" ? (
          <div className="flex flex-col gap-6">
            <AuthHeading
              title="Digite o código"
              description={
                <>
                  Se houver uma conta com <AuthEmail>{email}</AuthEmail>, você
                  receberá um código de 6 dígitos em instantes.
                </>
              }
            />
            <CodeEntry
              id="reset-code"
              initialError={codeError}
              startCoolingDown={codeError === null}
              // The code is checked together with the new password.
              submit={async () => ({ error: null })}
              onSuccess={(code) => {
                setOtp(code)
                setCodeError(null)
                go("password", 1)
              }}
              onResend={() =>
                runResend(() =>
                  authClient.emailOtp.requestPasswordReset({ email })
                )
              }
            />
          </div>
        ) : (
          <PasswordStep
            email={email}
            next={next}
            otp={otp}
            initialValues={passwords}
            onBack={(values) => {
              setPasswords(values)
              go("code", -1)
            }}
            onCodeRejected={(message, values) => {
              setPasswords(values)
              setOtp("")
              setCodeError(message)
              go("code", -1)
            }}
          />
        )}
      </StepTransition>

      <AuthFooter>
        <AuthLink href={authHref("/sign-in", { email, next })}>
          Voltar para entrar
        </AuthLink>
      </AuthFooter>
    </div>
  )
}

function PasswordStep({
  email,
  next,
  otp,
  initialValues,
  onBack,
  onCodeRejected,
}: {
  email: string
  next: string | null
  otp: string
  initialValues: NewPasswordInput
  onBack: (values: NewPasswordInput) => void
  onCodeRejected: (message: string, values: NewPasswordInput) => void
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<
    NewPasswordInput,
    unknown,
    z.output<typeof newPasswordSchema>
  >({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: initialValues,
  })
  const { errors } = form.formState

  async function onSubmit({ password }: z.output<typeof newPasswordSchema>) {
    setPending(true)
    setFormError(null)

    try {
      const { error } = await authClient.emailOtp.resetPassword({
        email,
        otp,
        password,
      })

      if (!error) {
        toast.success("Senha redefinida", {
          description: "Entre com a nova senha.",
        })
        router.replace(authHref("/sign-in", { email, next }))
        return
      }

      if (error.code && CODE_FAILURES.has(error.code)) {
        onCodeRejected(
          authErrorMessage(error, "Código incorreto"),
          form.getValues()
        )
        return
      }

      setFormError(
        authErrorMessage(
          error,
          "Não foi possível redefinir a senha. Tente novamente."
        )
      )
    } catch {
      setFormError("Não foi possível conectar. Tente novamente.")
    }

    flushSync(() => setPending(false))
    form.setFocus("password")
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-6"
    >
      <AuthHeading
        title="Crie uma nova senha"
        description="Use pelo menos 8 caracteres."
      />

      <FieldGroup>
        <TextField
          id="reset-password"
          label="Nova senha"
          password
          autoComplete="new-password"
          autoFocus
          disabled={pending}
          error={errors.password?.message}
          {...form.register("password")}
        />
        <TextField
          id="reset-confirm"
          label="Confirmar senha"
          password
          autoComplete="new-password"
          disabled={pending}
          error={errors.confirm?.message}
          {...form.register("confirm")}
        />
        {formError ? <FieldError>{formError}</FieldError> : null}
      </FieldGroup>

      <div className="flex flex-col gap-2">
        <SubmitButton pending={pending}>Redefinir senha</SubmitButton>
        <Button
          type="button"
          variant="ghost"
          className="h-9 w-full text-muted-foreground hover:text-foreground"
          disabled={pending}
          onClick={() => onBack(form.getValues())}
        >
          Voltar
        </Button>
      </div>
    </form>
  )
}

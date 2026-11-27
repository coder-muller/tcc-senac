"use client"

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { OtpCodeField } from "@/components/auth/otp-code-field"
import { socialProviders } from "@/components/auth/social-providers"
import { ResendCodeButton } from "@/components/auth/resend-code-button"
import { AccountFormDialog } from "@/components/protected/account/account-form-dialog"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { useAccount } from "@/hooks/use-account"
import {
  OTP_LENGTH,
  requestEmailChangeSchema,
  type RequestEmailChangeInput,
} from "@/lib/auth/credential-schemas"

type Step = "email" | "code"

// One timing family for the step swap and the height that follows it.
const STEP_TRANSITION = { duration: 0.2, ease: [0.23, 1, 0.32, 1] } as const
const SLIDE_PX = 10

export function ChangeEmailDialog({
  open,
  onOpenChange,
  onSessionExpired,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Returns true when the sign-in aged out and the prompt took over. */
  onSessionExpired: () => boolean
}) {
  const formId = useId()
  const reduceMotion = useReducedMotion()
  const { requestEmailChangeMutation, changeEmailMutation, linkedAccounts } =
    useAccount()
  const linkedSocialLabels = socialProviders
    .filter(({ id }) => linkedAccounts.some((a) => a.providerId === id))
    .map(({ label }) => label)

  const [step, setStep] = useState<Step>("email")
  const [direction, setDirection] = useState<1 | -1>(1)
  const [newEmail, setNewEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [codeError, setCodeError] = useState<string | null>(null)

  const form = useForm<RequestEmailChangeInput>({
    resolver: zodResolver(requestEmailChangeSchema),
    defaultValues: { newEmail: "" },
  })

  const pending =
    requestEmailChangeMutation.isPending || changeEmailMutation.isPending

  function goTo(next: Step) {
    setDirection(next === "code" ? 1 : -1)
    setStep(next)
    setOtp("")
    setCodeError(null)
  }

  // Read at call time, so two quick calls in one render cannot both pass.
  const inFlight = useRef(false)

  function onRequest({ newEmail: value }: RequestEmailChangeInput) {
    if (inFlight.current) return
    inFlight.current = true
    const email = value.trim().toLowerCase()

    requestEmailChangeMutation.mutate(
      { newEmail: email },
      {
        onSuccess: () => {
          setNewEmail(email)
          goTo("code")
        },
        onError: (error) => {
          if (onSessionExpired()) return
          form.setError("newEmail", { message: error.message })
        },
        onSettled: () => {
          inFlight.current = false
        },
      }
    )
  }

  function verify(code: string) {
    if (inFlight.current || code.length !== OTP_LENGTH) return
    inFlight.current = true

    changeEmailMutation.mutate(
      { newEmail, otp: code },
      {
        onSuccess: () => {
          onOpenChange(false)
          toast.success("Email alterado", { description: newEmail })
        },
        onError: (error) => {
          if (onSessionExpired()) return
          setOtp("")
          setCodeError(error.message)
        },
        onSettled: () => {
          inFlight.current = false
        },
      }
    )
  }

  async function resend() {
    try {
      await requestEmailChangeMutation.mutateAsync({ newEmail })
      toast.success("Código reenviado")
      return true
    } catch (error) {
      if (!onSessionExpired()) {
        toast.error("Não foi possível reenviar o código", {
          description: error instanceof Error ? error.message : undefined,
        })
      }
      return false
    }
  }

  const onCodeStep = step === "code"

  return (
    <AccountFormDialog
      open={open}
      onOpenChange={onOpenChange}
      pending={pending}
      title={onCodeStep ? "Confirmar email" : "Alterar email"}
      submit={
        onCodeStep
          ? {
              label: "Confirmar",
              onClick: () => verify(otp),
              disabled: otp.length !== OTP_LENGTH,
            }
          : { label: "Continuar", form: formId }
      }
      onBack={onCodeStep ? () => goTo("email") : undefined}
    >
      <HeightFollower>
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            variants={{
              enter: (d: number) => ({
                opacity: 0,
                x: reduceMotion ? 0 : d * SLIDE_PX,
              }),
              center: { opacity: 1, x: 0 },
              exit: (d: number) => ({
                opacity: 0,
                x: reduceMotion ? 0 : -d * SLIDE_PX,
              }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={STEP_TRANSITION}
            className="flex flex-col gap-6"
          >
            {onCodeStep ? (
              <>
                <ResponsiveDialogHeader>
                  <ResponsiveDialogTitle>Confirmar email</ResponsiveDialogTitle>
                  <ResponsiveDialogDescription>
                    Digite o código enviado para{" "}
                    <strong className="inline-block max-w-full font-medium [overflow-wrap:anywhere] text-foreground">
                      {newEmail}
                    </strong>
                  </ResponsiveDialogDescription>
                </ResponsiveDialogHeader>

                <div className="flex flex-col items-center gap-3">
                  <OtpCodeField
                    autoFocus
                    value={otp}
                    onChange={(value) => {
                      setOtp(value)
                      if (codeError) setCodeError(null)
                    }}
                    onComplete={verify}
                    disabled={pending}
                    invalid={codeError !== null}
                    aria-describedby={
                      codeError ? "change-email-code-error" : undefined
                    }
                  />
                  {codeError ? (
                    <p
                      id="change-email-code-error"
                      role="alert"
                      className="text-sm text-destructive"
                    >
                      {codeError}
                    </p>
                  ) : null}
                  <div className="flex items-center gap-1">
                    <ResendCodeButton onResend={resend} />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-foreground"
                      disabled={pending}
                      onClick={() => goTo("email")}
                    >
                      Trocar email
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <ResponsiveDialogHeader>
                  <ResponsiveDialogTitle>Alterar email</ResponsiveDialogTitle>
                  <ResponsiveDialogDescription>
                    Enviaremos um código de 6 dígitos para o novo endereço.
                  </ResponsiveDialogDescription>
                </ResponsiveDialogHeader>

                <form
                  id={formId}
                  onSubmit={(event) => void form.handleSubmit(onRequest)(event)}
                  noValidate
                >
                  <FieldGroup>
                    <Controller
                      name="newEmail"
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel htmlFor="change-email-new">
                            Novo email
                          </FieldLabel>
                          <Input
                            {...field}
                            id="change-email-new"
                            type="email"
                            placeholder="exemplo@email.com"
                            inputMode="email"
                            autoComplete="email"
                            autoFocus
                            disabled={pending}
                            aria-invalid={fieldState.invalid}
                            aria-describedby={
                              fieldState.invalid ||
                              linkedSocialLabels.length > 0
                                ? "change-email-new-hint"
                                : undefined
                            }
                          />
                          {fieldState.invalid ? (
                            <FieldError id="change-email-new-hint">
                              {fieldState.error?.message}
                            </FieldError>
                          ) : linkedSocialLabels.length > 0 ? (
                            <FieldDescription id="change-email-new-hint">
                              {linkedSocialLabels.join(" e ")}{" "}
                              {linkedSocialLabels.length > 1
                                ? "continuam conectados."
                                : "continua conectado."}
                            </FieldDescription>
                          ) : null}
                        </Field>
                      )}
                    />
                  </FieldGroup>
                </form>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </HeightFollower>
    </AccountFormDialog>
  )
}

/**
 * Animates its height to whatever the current step measures, in the same
 * timing as the step swap, so the dialog reads as one object. The leaving
 * step is out of flow (popLayout), so the measure is the entering one.
 */
function HeightFollower({ children }: { children: ReactNode }) {
  const reduceMotion = useReducedMotion()
  const innerRef = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number | null>(null)

  useLayoutEffect(() => {
    const node = innerRef.current
    if (!node) return

    const observer = new ResizeObserver(() => setHeight(node.offsetHeight))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <motion.div
      // The padding keeps focus rings inside the clipped box.
      className="-mx-3 -my-1 overflow-hidden px-3 py-1"
      initial={false}
      animate={height === null ? undefined : { height: height + 8 }}
      transition={reduceMotion ? { duration: 0 } : STEP_TRANSITION}
    >
      <div ref={innerRef} className="relative">
        {children}
      </div>
    </motion.div>
  )
}

"use client"

import { useId, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { AccountFormDialog } from "@/components/protected/account/account-form-dialog"
import { PasswordInput } from "@/components/auth/password-input"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { useAccount } from "@/hooks/use-account"
import {
  PASSWORD_MIN_LENGTH,
  setPasswordSchema,
} from "@/lib/auth/credential-schemas"

const formSchema = setPasswordSchema
  .extend({ confirmPassword: z.string().min(1, "Confirme a senha") })
  .refine(
    ({ newPassword, confirmPassword }) => newPassword === confirmPassword,
    {
      path: ["confirmPassword"],
      message: "As senhas não conferem",
    }
  )

type FormValues = z.infer<typeof formSchema>

export function SetPasswordDialog({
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
  const { setPasswordMutation } = useAccount()
  const [serverError, setServerError] = useState<string | null>(null)
  const pending = setPasswordMutation.isPending

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  })

  function onSubmit({ newPassword }: FormValues) {
    setServerError(null)
    setPasswordMutation.mutate(
      { newPassword },
      {
        onSuccess: () => {
          onOpenChange(false)
          toast.success("Senha criada", {
            description: "Agora você também pode entrar com seu email e senha.",
          })
        },
        onError: (error) => {
          if (onSessionExpired()) return
          setServerError(error.message)
        },
      }
    )
  }

  return (
    <AccountFormDialog
      open={open}
      onOpenChange={onOpenChange}
      pending={pending}
      title="Definir senha"
      submit={{ label: "Definir senha", shortLabel: "Salvar", form: formId }}
    >
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>Definir senha</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>
          Entre também com seu email e senha. Google e GitHub continuam
          funcionando.
        </ResponsiveDialogDescription>
      </ResponsiveDialogHeader>

      <form id={formId} onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup className="gap-5">
          <Controller
            name="newPassword"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="set-password-new">Nova senha</FieldLabel>
                <PasswordInput
                  {...field}
                  id="set-password-new"
                  autoComplete="new-password"
                  disabled={pending}
                  aria-invalid={fieldState.invalid}
                  aria-describedby="set-password-new-hint"
                />
                {fieldState.invalid ? (
                  <FieldError id="set-password-new-hint">
                    {fieldState.error?.message}
                  </FieldError>
                ) : (
                  <FieldDescription id="set-password-new-hint">
                    Pelo menos {PASSWORD_MIN_LENGTH} caracteres
                  </FieldDescription>
                )}
              </Field>
            )}
          />

          <Controller
            name="confirmPassword"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="set-password-confirm">
                  Confirmar senha
                </FieldLabel>
                <PasswordInput
                  {...field}
                  id="set-password-confirm"
                  autoComplete="new-password"
                  disabled={pending}
                  aria-invalid={fieldState.invalid}
                  aria-describedby={
                    fieldState.invalid
                      ? "set-password-confirm-error"
                      : undefined
                  }
                />
                {fieldState.invalid ? (
                  <FieldError id="set-password-confirm-error">
                    {fieldState.error?.message}
                  </FieldError>
                ) : null}
              </Field>
            )}
          />

          {serverError ? <FieldError>{serverError}</FieldError> : null}
        </FieldGroup>
      </form>
    </AccountFormDialog>
  )
}

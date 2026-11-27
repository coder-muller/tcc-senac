"use client"

import { useId, useState } from "react"
import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { AccountFormDialog } from "@/components/protected/account/account-form-dialog"
import { PasswordInput } from "@/components/auth/password-input"
import { Checkbox } from "@/components/ui/checkbox"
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
  changePasswordSchema,
  PASSWORD_MIN_LENGTH,
} from "@/lib/auth/credential-schemas"

const formSchema = changePasswordSchema
  .extend({ confirmPassword: z.string().min(1, "Confirme a nova senha") })
  .refine(
    ({ newPassword, confirmPassword }) => newPassword === confirmPassword,
    {
      path: ["confirmPassword"],
      message: "As senhas não conferem",
    }
  )

type FormValues = z.infer<typeof formSchema>

export function ChangePasswordDialog({
  open,
  onOpenChange,
  email,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  email: string
}) {
  const formId = useId()
  const { changePasswordMutation } = useAccount()
  const [serverError, setServerError] = useState<string | null>(null)
  const pending = changePasswordMutation.isPending

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
      revokeOtherSessions: true,
    },
  })

  function onSubmit({
    currentPassword,
    newPassword,
    revokeOtherSessions,
  }: FormValues) {
    setServerError(null)
    changePasswordMutation.mutate(
      { currentPassword, newPassword, revokeOtherSessions },
      {
        onSuccess: () => {
          onOpenChange(false)
          toast.success("Senha alterada", {
            description: revokeOtherSessions
              ? "As outras sessões foram encerradas."
              : undefined,
          })
        },
        onError: (error) => {
          if (/senha atual/i.test(error.message)) {
            form.setError("currentPassword", { message: error.message })
            form.setFocus("currentPassword")
            return
          }

          setServerError(error.message)
        },
      }
    )
  }

  const forgotHref = `/forgot-password?email=${encodeURIComponent(email)}&next=/account`

  return (
    <AccountFormDialog
      open={open}
      onOpenChange={onOpenChange}
      pending={pending}
      title="Trocar senha"
      submit={{ label: "Trocar senha", shortLabel: "Salvar", form: formId }}
    >
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>Trocar senha</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>
          Digite a senha atual e escolha uma nova.
        </ResponsiveDialogDescription>
      </ResponsiveDialogHeader>

      <form id={formId} onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup className="gap-5">
          <Controller
            name="currentPassword"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="change-password-current">
                  Senha atual
                </FieldLabel>
                <PasswordInput
                  {...field}
                  id="change-password-current"
                  autoComplete="current-password"
                  disabled={pending}
                  aria-invalid={fieldState.invalid}
                  aria-describedby={
                    fieldState.invalid
                      ? "change-password-current-error"
                      : undefined
                  }
                />
                {fieldState.invalid ? (
                  <FieldError id="change-password-current-error">
                    {fieldState.error?.message}
                  </FieldError>
                ) : null}
                <Link
                  href={forgotHref}
                  className="w-fit text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  Esqueceu a senha atual?
                </Link>
              </Field>
            )}
          />

          <Controller
            name="newPassword"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="change-password-new">
                  Nova senha
                </FieldLabel>
                <PasswordInput
                  {...field}
                  id="change-password-new"
                  autoComplete="new-password"
                  disabled={pending}
                  aria-invalid={fieldState.invalid}
                  aria-describedby="change-password-new-hint"
                />
                {fieldState.invalid ? (
                  <FieldError id="change-password-new-hint">
                    {fieldState.error?.message}
                  </FieldError>
                ) : (
                  <FieldDescription id="change-password-new-hint">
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
                <FieldLabel htmlFor="change-password-confirm">
                  Confirmar nova senha
                </FieldLabel>
                <PasswordInput
                  {...field}
                  id="change-password-confirm"
                  autoComplete="new-password"
                  disabled={pending}
                  aria-invalid={fieldState.invalid}
                  aria-describedby={
                    fieldState.invalid
                      ? "change-password-confirm-error"
                      : undefined
                  }
                />
                {fieldState.invalid ? (
                  <FieldError id="change-password-confirm-error">
                    {fieldState.error?.message}
                  </FieldError>
                ) : null}
              </Field>
            )}
          />

          <Controller
            name="revokeOtherSessions"
            control={form.control}
            render={({ field }) => (
              <Field orientation="horizontal">
                <Checkbox
                  id="change-password-revoke"
                  checked={field.value}
                  onCheckedChange={(checked) =>
                    field.onChange(checked === true)
                  }
                  disabled={pending}
                />
                <FieldLabel
                  htmlFor="change-password-revoke"
                  className="font-normal"
                >
                  Encerrar as outras sessões
                </FieldLabel>
              </Field>
            )}
          />

          {serverError ? <FieldError>{serverError}</FieldError> : null}
        </FieldGroup>
      </form>
    </AccountFormDialog>
  )
}

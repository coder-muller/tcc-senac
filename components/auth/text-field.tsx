import type { ComponentProps, ReactNode } from "react"

import { PasswordInput } from "@/components/auth/password-input"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

type TextFieldProps = Omit<ComponentProps<typeof Input>, "type" | "id"> & {
  id: string
  label: ReactNode
  /** Sits on the right of the label, e.g. "Esqueci a senha". */
  labelAction?: ReactNode
  description?: ReactNode
  error?: string
  password?: boolean
  type?: "text" | "email"
}

/** Label + input + helper/error wired with aria-describedby. */
export function TextField({
  id,
  label,
  labelAction,
  description,
  error,
  password,
  type = "text",
  ...props
}: TextFieldProps) {
  const descriptionId = `${id}-description`
  const errorId = `${id}-error`
  const describedBy =
    [error ? errorId : null, description ? descriptionId : null]
      .filter(Boolean)
      .join(" ") || undefined

  const shared = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
  } as const

  return (
    <Field data-invalid={error ? true : undefined}>
      <div className="flex items-center justify-between gap-3">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {labelAction}
      </div>
      {password ? (
        <PasswordInput {...shared} {...props} />
      ) : (
        <Input
          {...shared}
          type={type}
          placeholder={type === "email" ? "exemplo@email.com" : undefined}
          {...props}
        />
      )}
      {description ? (
        <FieldDescription id={descriptionId}>{description}</FieldDescription>
      ) : null}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </Field>
  )
}

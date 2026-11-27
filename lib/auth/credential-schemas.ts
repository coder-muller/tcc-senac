import { z } from "zod"

export const OTP_LENGTH = 6
export const OTP_EXPIRES_IN_SECONDS = 600
export const OTP_RESEND_COOLDOWN_SECONDS = 60
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

function normalizeWhitespace(value: unknown): unknown {
  if (typeof value !== "string") {
    return value
  }

  return value.trim().replace(/\s+/g, " ")
}

export const nameSchema = z.preprocess(
  normalizeWhitespace,
  z
    .string()
    .min(6, "O nome deve ter pelo menos 6 caracteres")
    .max(64, "O nome deve ter no máximo 64 caracteres")
)

export const emailSchema = z
  .string("Informe um email válido")
  .trim()
  .toLowerCase()
  .pipe(z.email("Informe um email válido"))

export const passwordSchema = z
  .string("Informe uma senha")
  .min(
    PASSWORD_MIN_LENGTH,
    `A senha deve ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres`
  )
  .max(
    PASSWORD_MAX_LENGTH,
    `A senha deve ter no máximo ${PASSWORD_MAX_LENGTH} caracteres`
  )

export const otpSchema = z
  .string("Digite os 6 dígitos do código")
  .trim()
  .regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), "Digite os 6 dígitos do código")

export const signUpSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
})

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string("Informe sua senha").min(1, "Informe sua senha"),
})

export const resetPasswordSchema = z.object({
  otp: otpSchema,
  password: passwordSchema,
})

export const setPasswordSchema = z.object({
  newPassword: passwordSchema,
})

export const changePasswordSchema = z.object({
  currentPassword: z
    .string("Informe sua senha atual")
    .min(1, "Informe sua senha atual"),
  newPassword: passwordSchema,
  revokeOtherSessions: z.boolean(),
})

export const requestEmailChangeSchema = z.object({
  newEmail: emailSchema,
})

export const changeEmailSchema = z.object({
  newEmail: emailSchema,
  otp: otpSchema,
})

export type SignUpInput = z.input<typeof signUpSchema>
export type SignInInput = z.input<typeof signInSchema>
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>
export type SetPasswordInput = z.input<typeof setPasswordSchema>
export type ChangePasswordInput = z.input<typeof changePasswordSchema>
export type RequestEmailChangeInput = z.input<typeof requestEmailChangeSchema>
export type ChangeEmailInput = z.input<typeof changeEmailSchema>

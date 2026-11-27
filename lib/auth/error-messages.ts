type AuthErrorLike = {
  code?: string | null
  message?: string | null
  status?: number
}

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email ou senha incorretos",
  EMAIL_NOT_VERIFIED: "Confirme seu email para entrar",
  USER_ALREADY_EXISTS: "Já existe uma conta com este email",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com este email",
  INVALID_OTP: "Código incorreto",
  OTP_EXPIRED: "Código expirado. Peça um novo.",
  TOO_MANY_ATTEMPTS: "Muitas tentativas. Peça um novo código.",
  PASSWORD_TOO_SHORT: "A senha deve ter pelo menos 8 caracteres",
  PASSWORD_TOO_LONG: "A senha deve ter no máximo 128 caracteres",
  INVALID_PASSWORD: "Senha atual incorreta",
  PASSWORD_ALREADY_SET: "Você já tem uma senha definida",
  SESSION_NOT_FRESH: "Por segurança, entre novamente antes de continuar",
  USER_NOT_FOUND: "Conta não encontrada",
  INVALID_EMAIL: "Informe um email válido",
}

/** Maps a better-auth error to pt-BR copy; unknown errors use the fallback. */
export function authErrorMessage(
  error: AuthErrorLike | null | undefined,
  fallback: string
): string {
  if (!error) {
    return fallback
  }

  if (error.code && MESSAGES[error.code]) {
    return MESSAGES[error.code]
  }

  if (error.status === 429) {
    return "Muitas tentativas. Aguarde um instante e tente de novo."
  }

  return fallback
}

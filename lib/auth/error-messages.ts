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

function readString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined
}

/**
 * Maps a better-auth error to pt-BR copy; unknown errors use the fallback.
 * Reads both the client shape (`{ code, status: number }`) and a server
 * `APIError` (`body.code`, `status: "TOO_MANY_REQUESTS"`, `statusCode`).
 */
export function authErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== "object") {
    return fallback
  }

  const record = error as Record<string, unknown>
  const body =
    record.body && typeof record.body === "object"
      ? (record.body as Record<string, unknown>)
      : undefined
  const code = readString(record.code) ?? readString(body?.code)

  if (code && MESSAGES[code]) {
    return MESSAGES[code]
  }

  if (
    record.status === 429 ||
    record.statusCode === 429 ||
    record.status === "TOO_MANY_REQUESTS"
  ) {
    return "Muitas tentativas. Aguarde um instante e tente de novo."
  }

  return fallback
}

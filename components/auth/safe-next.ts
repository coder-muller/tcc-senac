export type AuthSearchParams = Record<string, string | string[] | undefined>

export const DEFAULT_AFTER_SIGN_IN = "/dashboard"

function first(raw: string | string[] | null | undefined) {
  return Array.isArray(raw) ? raw[0] : raw
}

/**
 * The `next` param: a same-origin relative path or nothing. Rejects
 * protocol-relative ("//x"), backslash tricks and control characters.
 */
export function safeNext(
  raw: string | string[] | null | undefined
): string | null {
  const value = first(raw)

  if (!value || value.length > 512) return null
  if (!value.startsWith("/") || value.startsWith("//")) return null
  if (value.includes("\\")) return null
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) return null

  return value
}

/** The `email` param, only to prefill a field. */
export function emailParam(
  raw: string | string[] | null | undefined
): string | null {
  const value = first(raw)?.trim()

  return value && value.length <= 254 ? value : null
}

/** Builds a link between auth pages, carrying `email`, `next` and `sent`. */
export function authHref(
  path: string,
  {
    email,
    next,
    sent,
  }: { email?: string | null; next?: string | null; sent?: boolean } = {}
) {
  const query = new URLSearchParams()

  if (email) query.set("email", email)
  if (next) query.set("next", next)
  if (sent) query.set("sent", "1")

  const search = query.toString()

  return search ? `${path}?${search}` : path
}

export function safeNextOrDefault(next: string | null) {
  return next ?? DEFAULT_AFTER_SIGN_IN
}

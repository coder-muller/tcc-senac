const UNIQUE_VIOLATION = "23505"

function postgresErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) {
    return undefined
  }

  if ("code" in error && typeof error.code === "string") {
    return error.code
  }

  return undefined
}

export function isUniqueViolation(error: unknown) {
  let current: unknown = error

  for (let depth = 0; depth < 3 && current; depth += 1) {
    if (postgresErrorCode(current) === UNIQUE_VIOLATION) {
      return true
    }

    if (typeof current === "object" && current !== null && "cause" in current) {
      current = current.cause
      continue
    }

    break
  }

  return false
}

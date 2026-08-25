export type AuditSnapshot = Record<string, unknown>

const OMITTED_KEYS = new Set(["storageKey"])
const COMPARE_IGNORED_KEYS = new Set(["updatedAt"])

function replacer(key: string, value: unknown) {
  if (OMITTED_KEYS.has(key)) {
    return undefined
  }

  if (value instanceof Date) {
    return value.toISOString()
  }

  return value
}

export function toAuditSnapshot(value: unknown): AuditSnapshot | null {
  if (value == null) {
    return null
  }

  return JSON.parse(JSON.stringify(value, replacer)) as AuditSnapshot
}

function stripIgnoredKeys(
  snapshot: AuditSnapshot | null
): AuditSnapshot | null {
  if (!snapshot) {
    return snapshot
  }

  const next: AuditSnapshot = {}

  for (const [key, value] of Object.entries(snapshot)) {
    if (COMPARE_IGNORED_KEYS.has(key)) {
      continue
    }

    next[key] = value
  }

  return next
}

export function auditSnapshotsEqual(
  previous: AuditSnapshot | null,
  next: AuditSnapshot | null
): boolean {
  return (
    JSON.stringify(stripIgnoredKeys(previous)) ===
    JSON.stringify(stripIgnoredKeys(next))
  )
}

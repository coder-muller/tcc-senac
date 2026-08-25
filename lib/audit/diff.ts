import { getAuditFieldLabel } from "./field-labels"
import type { AuditSnapshot } from "./snapshot"

export type AuditDiffEntry = {
  key: string
  label: string
  previous: unknown
  next: unknown
  kind: "added" | "removed" | "changed"
}

const HIDDEN_DIFF_KEYS = new Set(["organizationId"])

function collectKeys(
  previous: AuditSnapshot | null,
  next: AuditSnapshot | null
): string[] {
  const keys = new Set<string>([
    ...Object.keys(previous ?? {}),
    ...Object.keys(next ?? {}),
  ])

  return [...keys].sort((left, right) =>
    getAuditFieldLabel(left).localeCompare(getAuditFieldLabel(right), "pt-BR")
  )
}

function valuesEqual(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}

export function diffAuditSnapshots(
  previous: AuditSnapshot | null,
  next: AuditSnapshot | null
): AuditDiffEntry[] {
  const entries: AuditDiffEntry[] = []

  for (const key of collectKeys(previous, next)) {
    if (HIDDEN_DIFF_KEYS.has(key)) {
      continue
    }

    const previousValue = previous?.[key]
    const nextValue = next?.[key]
    const hadPrevious = previous != null && key in previous
    const hadNext = next != null && key in next

    if (hadPrevious && hadNext && valuesEqual(previousValue, nextValue)) {
      continue
    }

    const kind: AuditDiffEntry["kind"] = !hadPrevious
      ? "added"
      : !hadNext
        ? "removed"
        : "changed"

    entries.push({
      key,
      label: getAuditFieldLabel(key),
      previous: hadPrevious ? previousValue : undefined,
      next: hadNext ? nextValue : undefined,
      kind,
    })
  }

  return entries
}

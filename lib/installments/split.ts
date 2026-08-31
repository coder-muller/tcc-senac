import { addMonths } from "date-fns"

import {
  canonicalAmountToCents,
  toBRLAmountString,
  toDateValue,
} from "@/lib/formatters"

export const MIN_INSTALLMENT_COUNT = 2
export const MAX_INSTALLMENT_COUNT = 24

export type InstallmentDraft = {
  /** Stable key so React rows keep identity across recalculations. */
  key: string
  number: number
  dueDate: string
  /** Canonical amount, e.g. "100.00". */
  amount: string
  /** True once the user edits the amount by hand. */
  locked: boolean
}

function draftKey(index: number) {
  return `installment-${index}`
}

/**
 * Splits `totalCents` across `count` slots. The remainder goes to the first
 * slot, matching how Brazilian installment plans are usually written.
 */
export function splitCents(totalCents: number, count: number): number[] {
  if (count <= 0) return []

  const base = Math.floor(totalCents / count)
  const remainder = totalCents - base * count

  return Array.from({ length: count }, (_, index) =>
    index === 0 ? base + remainder : base
  )
}

export function addMonthsToDateValue(dueDate: string, months: number): string {
  const [year, month, day] = dueDate.split("-").map(Number)

  if (!year || !month || !day) return dueDate

  return toDateValue(addMonths(new Date(year, month - 1, day), months))
}

/** Builds a fresh plan, ignoring any manual edits. */
export function buildInstallments({
  totalCents,
  count,
  firstDueDate,
}: {
  totalCents: number
  count: number
  firstDueDate: string
}): InstallmentDraft[] {
  return splitCents(totalCents, count).map((cents, index) => ({
    key: draftKey(index),
    number: index + 1,
    dueDate: addMonthsToDateValue(firstDueDate, index),
    amount: toBRLAmountString(cents),
    locked: false,
  }))
}

export function sumCents(amounts: number[]): number {
  return amounts.reduce((total, cents) => total + cents, 0)
}

/**
 * Keeps the plan's total invariant: amounts the user edited by hand stay put,
 * and the untouched ones absorb whatever is left. The remainder lands on the
 * first free row, matching how `splitCents` distributes it.
 */
export function rebalanceInstallments(
  drafts: InstallmentDraft[],
  totalCents: number
): InstallmentDraft[] {
  const free = drafts.filter((draft) => !draft.locked)

  if (free.length === 0) return drafts

  const lockedCents = drafts
    .filter((draft) => draft.locked)
    .reduce((total, draft) => total + canonicalAmountToCents(draft.amount), 0)

  const remaining = Math.max(totalCents - lockedCents, 0)
  const shares = splitCents(remaining, free.length)

  let freeIndex = 0

  return drafts.map((draft) => {
    if (draft.locked) return draft

    const cents = shares[freeIndex] ?? 0
    freeIndex += 1

    return { ...draft, amount: toBRLAmountString(cents) }
  })
}

export function draftsTotalCents(drafts: InstallmentDraft[]): number {
  return drafts.reduce(
    (total, draft) => total + canonicalAmountToCents(draft.amount),
    0
  )
}

/** Manual edits keyed by row index; absent keys follow the generated plan. */
export type InstallmentOverrides = Record<
  number,
  { dueDate?: string; amount?: string }
>

/**
 * Derives the full plan from the inputs plus whatever the user edited by hand,
 * so the table is pure state-of-the-inputs and never needs an effect to resync.
 */
export function applyInstallmentOverrides({
  totalCents,
  count,
  firstDueDate,
  overrides,
}: {
  totalCents: number
  count: number
  firstDueDate: string
  overrides: InstallmentOverrides
}): InstallmentDraft[] {
  const drafts = buildInstallments({ totalCents, count, firstDueDate }).map(
    (draft, index) => {
      const override = overrides[index]

      if (!override) return draft

      return {
        ...draft,
        dueDate: override.dueDate ?? draft.dueDate,
        amount: override.amount ?? draft.amount,
        locked: override.amount !== undefined,
      }
    }
  )

  return rebalanceInstallments(drafts, totalCents)
}

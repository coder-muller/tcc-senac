import type { TransactionType } from "@/lib/db/schema"
import { canonicalAmountToCents, toBRLAmountString } from "@/lib/formatters"

export const DEFAULT_REPORT_CATEGORY_TYPE: TransactionType = "EXPENSE"

export function parseReportCategoryType(value: string | null): TransactionType {
  if (value === "INCOME" || value === "EXPENSE") {
    return value
  }

  return DEFAULT_REPORT_CATEGORY_TYPE
}

export const REPORT_CATEGORY_PARAM = "category"
export const REPORT_CATEGORY_PAGE_PARAM = "page"

const CATEGORY_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * A key off the URL is whatever someone pasted, and only three shapes mean
 * anything here. Anything else is dropped rather than carried to a server that
 * would answer a hand-edited link with an error panel.
 */
export function parseReportCategoryKey(value: string | null): string | null {
  const key = value?.trim()

  if (!key) return null

  if (key === UNCATEGORIZED_CATEGORY_KEY || key === OTHER_CATEGORY_KEY) {
    return key
  }

  return CATEGORY_ID_PATTERN.test(key) ? key : null
}

export function applyReportCategoryKeyToSearchParams(
  params: URLSearchParams,
  key: string | null
) {
  if (key) {
    params.set(REPORT_CATEGORY_PARAM, key)
  } else {
    params.delete(REPORT_CATEGORY_PARAM)
  }

  params.delete(REPORT_CATEGORY_PAGE_PARAM)
}

// A slice key is either a category id, or one of the two synthetic keys. Only
// "other" needs the breakdown to be resolved, since it stands for whichever
// categories the chart collapsed in this period.
export function categoryKeyToIds(key: string): Array<string | null> | null {
  if (key === UNCATEGORIZED_CATEGORY_KEY) {
    return [null]
  }

  if (key === OTHER_CATEGORY_KEY) {
    return null
  }

  return [key]
}

export function applyReportCategoryTypeToSearchParams(
  params: URLSearchParams,
  type: TransactionType
) {
  if (type === DEFAULT_REPORT_CATEGORY_TYPE) {
    params.delete("type")
    return
  }

  params.set("type", type)
}

export const UNCATEGORIZED_CATEGORY_KEY = "uncategorized"
export const OTHER_CATEGORY_KEY = "other"
export const UNCATEGORIZED_CATEGORY_LABEL = "Sem categoria"
export const OTHER_CATEGORY_LABEL = "Outras"
export const MAX_NAMED_CATEGORY_SLICES = 5
export const TOP_CATEGORY_SLICES = 4

export const CATEGORY_CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const

export type CategoryBreakdownRow = {
  categoryId: string | null
  name: string | null
  amount: string
}

export type CategoryBreakdownSlice = {
  key: string
  label: string
  amount: string
  cents: number
  percent: number
  color: string
  isOther: boolean
  categoryIds: Array<string | null>
}

export type CategoryBreakdown = {
  totalCents: number
  totalAmount: string
  slices: CategoryBreakdownSlice[]
}

type RankedCategory = {
  key: string
  label: string
  cents: number
  categoryIds: Array<string | null>
}

function categoryKey(row: CategoryBreakdownRow) {
  return row.categoryId ?? UNCATEGORIZED_CATEGORY_KEY
}

function categoryLabel(row: CategoryBreakdownRow) {
  const name = row.name?.trim()

  if (row.categoryId && name) {
    return name
  }

  return UNCATEGORIZED_CATEGORY_LABEL
}

function mergeCategoryRows(rows: CategoryBreakdownRow[]): RankedCategory[] {
  const merged = new Map<string, RankedCategory>()

  for (const row of rows) {
    const cents = canonicalAmountToCents(row.amount)

    if (cents <= 0) {
      continue
    }

    const key = categoryKey(row)
    const current = merged.get(key)

    if (current) {
      current.cents += cents
      continue
    }

    merged.set(key, {
      key,
      label: categoryLabel(row),
      cents,
      categoryIds: [row.categoryId],
    })
  }

  return [...merged.values()].sort((left, right) => {
    if (left.cents !== right.cents) {
      return right.cents - left.cents
    }

    return left.label.localeCompare(right.label, "pt-BR")
  })
}

function percentParts(cents: number[]): number[] {
  const total = cents.reduce((sum, value) => sum + value, 0)

  if (total <= 0) {
    return cents.map(() => 0)
  }

  const tenths = cents.map((value) => Math.floor((value * 1000) / total))
  let remainder = 1000 - tenths.reduce((sum, value) => sum + value, 0)

  const order = tenths
    .map((_, index) => index)
    .sort((left, right) => {
      const leftRemainder = (cents[left]! * 1000) % total
      const rightRemainder = (cents[right]! * 1000) % total

      if (leftRemainder !== rightRemainder) {
        return rightRemainder - leftRemainder
      }

      return left - right
    })

  for (const index of order) {
    if (remainder <= 0) {
      break
    }

    tenths[index]! += 1
    remainder -= 1
  }

  return tenths.map((value) => value / 10)
}

export function isCategoryBreakdownEmpty(rows: CategoryBreakdownRow[]) {
  return mergeCategoryRows(rows).length === 0
}

export function buildCategoryBreakdown(
  rows: CategoryBreakdownRow[]
): CategoryBreakdown {
  const ranked = mergeCategoryRows(rows)
  const named =
    ranked.length <= MAX_NAMED_CATEGORY_SLICES
      ? ranked
      : ranked.slice(0, TOP_CATEGORY_SLICES)
  const otherCents =
    ranked.length <= MAX_NAMED_CATEGORY_SLICES
      ? 0
      : ranked
          .slice(TOP_CATEGORY_SLICES)
          .reduce((sum, category) => sum + category.cents, 0)

  const pieces: Array<RankedCategory & { isOther: boolean }> = named.map(
    (category) => ({
      ...category,
      isOther: false,
    })
  )

  if (otherCents > 0) {
    pieces.push({
      key: OTHER_CATEGORY_KEY,
      label: OTHER_CATEGORY_LABEL,
      cents: otherCents,
      categoryIds: ranked
        .slice(TOP_CATEGORY_SLICES)
        .flatMap((category) => category.categoryIds),
      isOther: true,
    })
  }

  const totalCents = ranked.reduce((sum, category) => sum + category.cents, 0)
  const percents = percentParts(pieces.map((piece) => piece.cents))

  return {
    totalCents,
    totalAmount: toBRLAmountString(totalCents),
    slices: pieces.map((piece, index) => ({
      key: piece.key,
      label: piece.label,
      amount: toBRLAmountString(piece.cents),
      cents: piece.cents,
      percent: percents[index] ?? 0,
      color: CATEGORY_CHART_COLORS[index] ?? CATEGORY_CHART_COLORS[4],
      isOther: piece.isOther,
      categoryIds: piece.categoryIds,
    })),
  }
}

/** Every list loads this many rows at a time as the user scrolls. */
export const LIST_PAGE_SIZE = 20

/**
 * What a page of an infinite list carries beside its rows, for servers that
 * answer with a `limit + 1` fetch (see `takeListPage`). `total` (and any other
 * aggregate) is counted on the first page only.
 */
export type ListPageMeta = {
  page: number
  limit: number
  /** Another page follows; read from one extra row, never from a count. */
  hasMore: boolean
  /** Every match of the filters; `null` past the first page. */
  total: number | null
}

/**
 * Splits a `limit + 1` fetch into the page and whether another one follows.
 * Pair it with `.limit(limit + 1).offset((page - 1) * limit)`.
 */
export function takeListPage<Row>(
  rows: Row[],
  limit: number
): { rows: Row[]; hasMore: boolean } {
  const hasMore = rows.length > limit
  return { rows: hasMore ? rows.slice(0, limit) : rows, hasMore }
}

/** `getNextPageParam` for `useInfiniteQuery` over a `ListPageMeta` page. */
export function nextListPage(last: ListPageMeta): number | undefined {
  return last.hasMore ? last.page + 1 : undefined
}

/**
 * `getNextPageParam` for servers that already answer `{ total, page, limit }`
 * on every page: another page follows while the loaded rows fall short of
 * the total.
 */
export function nextPageFromTotal(last: {
  page: number
  limit: number
  total: number
}): number | undefined {
  return last.page * last.limit < last.total ? last.page + 1 : undefined
}

/**
 * The loaded pages as one list. Offset pages shift when a row is added while
 * the user scrolls, so a row may arrive twice; the first copy wins.
 */
export function flattenListPages<Page, Row>(
  pages: readonly Page[],
  select: (page: Page) => readonly Row[],
  getId: (row: Row) => string
): Row[] {
  const seen = new Set<string>()
  const rows: Row[] = []

  for (const page of pages) {
    for (const row of select(page)) {
      const id = getId(row)
      if (seen.has(id)) continue
      seen.add(id)
      rows.push(row)
    }
  }

  return rows
}

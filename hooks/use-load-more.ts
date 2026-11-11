"use client"

import { useEffect, useRef, useState } from "react"

// About a page of rows ahead: the next page usually lands before the user
// reaches the end, so the scroll never waits.
const PREFETCH_MARGIN = "0px 0px 640px 0px"

type LoadMoreOptions = {
  hasNextPage: boolean
  isFetchingNextPage: boolean
  fetchNextPage: () => unknown
  /** Off while the previous filter's rows are on screen or after a failed
   *  page, which waits for an explicit retry instead of looping. */
  enabled?: boolean
  /** The scroll container when the list scrolls inside a card; the viewport
   *  otherwise. */
  root?: Element | null
}

/**
 * Asks for the next page once the returned sentinel nears the end of the
 * scroll area. The observer is rebuilt after each page lands, and a fresh
 * observer reports the sentinel at once, so a short page that leaves the
 * sentinel in view keeps loading until the area fills.
 */
export function useLoadMore({
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  enabled = true,
  root = null,
}: LoadMoreOptions) {
  const [sentinel, setSentinel] = useState<Element | null>(null)
  const fetchNextPageRef = useRef(fetchNextPage)

  useEffect(() => {
    fetchNextPageRef.current = fetchNextPage
  })

  useEffect(() => {
    if (!sentinel || !enabled || !hasNextPage || isFetchingNextPage) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          void fetchNextPageRef.current()
        }
      },
      { root, rootMargin: PREFETCH_MARGIN }
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [sentinel, enabled, hasNextPage, isFetchingNextPage, root])

  return setSentinel
}

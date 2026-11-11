"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { ReloadIcon } from "@hugeicons/core-free-icons"

import { cn } from "@/lib/utils"
import { useLoadMore } from "@/hooks/use-load-more"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

/** The slice of a `useInfiniteQuery` result the footer reads. */
export type InfiniteListQuery = {
  hasNextPage: boolean
  isFetching: boolean
  isFetchingNextPage: boolean
  isFetchNextPageError: boolean
  isPlaceholderData: boolean
  fetchNextPage: () => unknown
}

/**
 * The end of an infinite list: an invisible tripwire that loads the next page
 * ahead of the scroll, a spinner when the user outruns it and a retry when a
 * page fails. Gone once every row is on screen.
 */
export function ListLoadMore({
  query,
  root,
  className,
}: {
  query: InfiniteListQuery
  /** The scroll container when the list scrolls inside a card. */
  root?: Element | null
  className?: string
}) {
  const {
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    isPlaceholderData,
    fetchNextPage,
  } = query

  const sentinelRef = useLoadMore({
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    // Pages of the previous filter are on screen until the new one loads;
    // asking for their next page would mix the two. A refetch after a
    // mutation would be cancelled by a next-page fetch, keeping stale rows.
    enabled: !isPlaceholderData && !isFetchNextPageError && !isFetching,
    root,
  })

  if (!hasNextPage && !isFetchNextPageError) return null

  return (
    <div
      ref={sentinelRef}
      className={cn(
        "flex min-h-12 items-center justify-center border-t px-4 py-2",
        className
      )}
    >
      {isFetchNextPageError && !isFetchingNextPage ? (
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span role="alert">Não foi possível carregar mais itens.</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void fetchNextPage()}
          >
            <HugeiconsIcon
              icon={ReloadIcon}
              strokeWidth={2}
              data-icon="inline-start"
            />
            Tentar de novo
          </Button>
        </div>
      ) : (
        <>
          {/* Held in place and faded rather than mounted, so the footer keeps
              its height and the rows above never jump. */}
          <Spinner
            aria-hidden
            role={undefined}
            aria-label={undefined}
            className={cn(
              "text-muted-foreground transition-opacity duration-150",
              isFetchingNextPage ? "opacity-100" : "opacity-0"
            )}
          />
          <span role="status" className="sr-only">
            {isFetchingNextPage ? "Carregando mais itens…" : ""}
          </span>
        </>
      )}
    </div>
  )
}

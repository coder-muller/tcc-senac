"use client"
import { Button } from "@/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons"

type ListPaginationProps = {
  page: number
  limit: number
  total: number
  onPageChange: (page: number) => void
  hasPreviousPage: boolean
  hasNextPage: boolean
  // The numbers belong to the previous page; don't let them promise more.
  isPlaceholder?: boolean
  /** "clientes" */
  itemLabel: string
}

export function ListPagination({
  page,
  limit,
  total,
  onPageChange,
  hasPreviousPage,
  hasNextPage,
  isPlaceholder = false,
  itemLabel,
}: ListPaginationProps) {
  const start = total > 0 ? (page - 1) * limit + 1 : 0
  const end = Math.min(page * limit, total)

  return (
    <div className="flex h-12 items-center justify-between gap-4 border-t px-4">
      <p
        className="min-w-0 truncate text-sm text-muted-foreground"
        aria-live="polite"
      >
        <span className="hidden sm:inline">Exibindo </span>
        <span className="font-medium text-foreground tabular-nums">
          {start}-{end}
        </span>{" "}
        de{" "}
        <span className="font-medium text-foreground tabular-nums">
          {total}
        </span>
        <span className="hidden sm:inline"> {itemLabel}</span>
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={!hasPreviousPage || isPlaceholder}
          aria-label="Página anterior"
          onClick={() => onPageChange(page - 1)}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={!hasNextPage || isPlaceholder}
          aria-label="Próxima página"
          onClick={() => onPageChange(page + 1)}
        >
          <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} />
        </Button>
      </div>
    </div>
  )
}

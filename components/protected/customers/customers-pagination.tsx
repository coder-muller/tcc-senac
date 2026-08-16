"use client"

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

type CustomersPaginationProps = {
  page: number
  limit: number
  total: number
  onPageChange: (page: number) => void
  hasPreviousPage: boolean
  hasNextPage: boolean
  itemLabel?: string
}

export function CustomersPagination({
  page,
  limit,
  total,
  onPageChange,
  hasPreviousPage,
  hasNextPage,
  itemLabel = "clientes",
}: CustomersPaginationProps) {
  const start = total > 0 ? (page - 1) * limit + 1 : 0
  const end = Math.min(page * limit, total)

  return (
    <div className="flex items-center justify-between gap-4 border-t px-4 py-2">
      <p className="text-sm text-muted-foreground">
        Exibindo{" "}
        <span className="font-medium text-foreground tabular-nums">
          {start}-{end}
        </span>{" "}
        de{" "}
        <span className="font-medium text-foreground tabular-nums">
          {total}
        </span>{" "}
        {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={!hasPreviousPage}
          aria-label="Página anterior"
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeftIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={!hasNextPage}
          aria-label="Próxima página"
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRightIcon />
        </Button>
      </div>
    </div>
  )
}

import type { ReactNode } from "react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { HugeiconsIcon } from "@hugeicons/react"
import { SearchIcon, SearchRemoveIcon } from "@hugeicons/core-free-icons"

/** The raised surface every list sits on; the page behind stays muted. */
export function ListCard({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        // `clip`, not `hidden`: a scroll container would pin the sticky day and
        // section headings to the card instead of the viewport.
        "overflow-clip rounded-xl bg-card shadow-xs ring-1 ring-foreground/10 dark:ring-input",
        className
      )}
    >
      {children}
    </div>
  )
}

/** Rendered inside the table when a search or filter matches nothing. */
export function ListNoResults({
  search,
  description,
  onClear,
}: {
  search: string
  description: string
  onClear: () => void
}) {
  return (
    <Empty className="border-0">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <HugeiconsIcon icon={SearchIcon} strokeWidth={2} />
        </EmptyMedia>
        <EmptyTitle>Nada encontrado</EmptyTitle>
        <EmptyDescription>
          {search ? (
            <>
              Nada corresponde a{" "}
              <span className="font-medium text-foreground">
                &quot;{search}&quot;
              </span>
              .
            </>
          ) : (
            description
          )}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" size="sm" onClick={onClear}>
          <HugeiconsIcon
            icon={SearchRemoveIcon}
            strokeWidth={2}
            data-icon="inline-start"
          />
          Limpar filtros
        </Button>
      </EmptyContent>
    </Empty>
  )
}

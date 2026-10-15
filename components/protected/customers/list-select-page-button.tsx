"use client"

import { Button } from "@/components/ui/button"

type SelectPageButtonProps = {
  selectedCount: number
  /** How many rows on this page the viewer may select. */
  eligibleCount: number
  onSelectPage: () => void
}

/**
 * The lists have no header checkbox, so once a row is picked the selection
 * bar offers the rest of the page; it leaves when nothing is left to add.
 */
export function SelectPageButton({
  selectedCount,
  eligibleCount,
  onSelectPage,
}: SelectPageButtonProps) {
  if (selectedCount >= eligibleCount) return null

  return (
    <Button variant="ghost" size="sm" onClick={onSelectPage}>
      Selecionar todos
      <span className="text-muted-foreground tabular-nums">
        ({eligibleCount})
      </span>
    </Button>
  )
}

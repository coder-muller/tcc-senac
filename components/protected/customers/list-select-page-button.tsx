"use client"

import { Button } from "@/components/ui/button"

type SelectLoadedButtonProps = {
  selectedCount: number
  /** How many loaded rows the viewer may select. */
  eligibleCount: number
  onSelectLoaded: () => void
}

/**
 * The lists have no header checkbox, so once a row is picked the selection
 * bar offers the rest of the rows loaded so far (the list scrolls
 * infinitely, so those are the only ones it can name); it leaves when
 * nothing is left to add.
 */
export function SelectLoadedButton({
  selectedCount,
  eligibleCount,
  onSelectLoaded,
}: SelectLoadedButtonProps) {
  if (selectedCount >= eligibleCount) return null

  return (
    <Button variant="ghost" size="sm" onClick={onSelectLoaded}>
      Selecionar carregados
      <span className="text-muted-foreground tabular-nums">
        ({eligibleCount})
      </span>
    </Button>
  )
}

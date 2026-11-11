"use client"

import { useEffect, useRef, useState } from "react"

import { revealRow } from "./reveal-row"

// Keep in sync with `--animate-row-highlight` in `app/globals.css`.
const ROW_HIGHLIGHT_MS = 1400
// How long a created row may take to show up among the loaded rows.
const ROW_ARRIVAL_MS = 3000

/**
 * Highlights a created row once the dialog that made it has finished closing.
 * When the row is among the loaded rows it flashes and is scrolled into view
 * (expanding via `enter` if it lands after the dialog closed); when it never shows up within a few seconds (it sorts
 * past the loaded pages) nothing happens, the toast already confirmed it.
 *
 *   const { highlight, onOpenChangeComplete, rowClassName } =
 *     useRowHighlight(rows, getId, scope, isDialogOpen, motion.enter)
 *   // after the create succeeds: highlight(created.id)
 *   // on the dialog: onOpenChangeComplete={onOpenChangeComplete}
 *   // on the list: rowClassName={rowClassName}
 */
export function useRowHighlight<TData>(
  rows: TData[] | undefined,
  getRowId: (row: TData) => string,
  scope: string,
  isDialogOpen: boolean,
  enter?: (ids: string[]) => void
) {
  const [highlightId, setHighlightId] = useState<string | null>(null)
  const [isSettled, setIsSettled] = useState(!isDialogOpen)
  const [previousScope, setPreviousScope] = useState(scope)
  const [wasDialogOpen, setWasDialogOpen] = useState(isDialogOpen)

  if (isDialogOpen !== wasDialogOpen) {
    setWasDialogOpen(isDialogOpen)
    if (isDialogOpen) setIsSettled(false)
  }

  if (scope !== previousScope) {
    setPreviousScope(scope)
    setHighlightId(null)
  }

  // A row that was already on screen when the dialog settled only flashes;
  // re-expanding it would collapse a visible row first. Only a row that
  // arrives afterwards (a slow refetch) expands into place.
  const arrivesLateFor = useRef<string | null>(null)

  const isPresent =
    highlightId !== null &&
    (rows?.some((row) => getRowId(row) === highlightId) ?? false)

  useEffect(() => {
    if (!highlightId || !isSettled) return

    if (!isPresent) {
      arrivesLateFor.current = highlightId
      const timer = window.setTimeout(
        () => setHighlightId(null),
        ROW_ARRIVAL_MS
      )
      return () => window.clearTimeout(timer)
    }

    if (arrivesLateFor.current === highlightId) enter?.([highlightId])
    arrivesLateFor.current = null
    revealRow(highlightId)
    const timer = window.setTimeout(
      () => setHighlightId(null),
      ROW_HIGHLIGHT_MS
    )
    return () => window.clearTimeout(timer)
    // `enter` is recreated every render; the effect runs per highlight.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightId, isSettled, isPresent])

  return {
    /** Marks the created row; call it once the create succeeded. */
    highlight: setHighlightId,
    /** For the dialog's `onOpenChangeComplete`. */
    onOpenChangeComplete: (open: boolean) => {
      if (!open) setIsSettled(true)
    },
    /** For `ListTable`'s `rowClassName` (combine with `cn` if it has one). */
    rowClassName: (row: TData) =>
      // Only once the dialog has closed, so the flash isn't spent behind it.
      isSettled && getRowId(row) === highlightId
        ? "animate-row-highlight"
        : undefined,
  }
}

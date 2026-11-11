"use client"

import { useEffect, useMemo, useState } from "react"

/**
 * How long a row takes to collapse or expand. Keep in sync with the 200ms
 * durations of the `[data-motion]` rules in `app/globals.css`.
 */
export const ROW_MOTION_MS = 200

export type RowMotion = "enter" | "exit"

type ExitingRow<TData> = {
  row: TData
  /** Where the row sat when it started leaving. */
  index: number
  /** The row right above it then, so appended pages don't drift it away. */
  anchorId: string | null
  /** The collapse finished; the row stays hidden until the data drops it. */
  done: boolean
  /** The data no longer carries the row; seeing it again means it is back. */
  gone: boolean
}

/**
 * Keeps rows that were just removed on screen long enough to collapse, and
 * marks rows that were just created so they expand. State only changes when a
 * motion starts or ends, never per frame.
 *
 *   const motion = useRowMotion(rows, getId, scope)
 *   motion.exit([id])   // before/while the delete runs: the row collapses
 *   motion.enter([id])  // a created row, or a delete that failed
 *   <ListTable data={motion.rows} rowMotion={motion} … />
 *
 * `scope` (e.g. the filter key) resets every motion when the list changes.
 */
export function useRowMotion<TData>(
  rows: TData[] | undefined,
  getRowId: (row: TData) => string,
  scope: string
) {
  const [exiting, setExiting] = useState<
    ReadonlyMap<string, ExitingRow<TData>>
  >(() => new Map())
  const [entering, setEntering] = useState<ReadonlySet<string>>(() => new Set())
  const [previousScope, setPreviousScope] = useState(scope)

  if (scope !== previousScope) {
    setPreviousScope(scope)
    setExiting(new Map())
    setEntering(new Set())
  }

  const displayed = useMemo(() => {
    if (!rows) return rows

    const present = new Set(rows.map(getRowId))
    const list = [...rows]
    const held = [...exiting]
      .filter(([id, entry]) => !entry.done && !present.has(id))
      .sort(([, a], [, b]) => a.index - b.index)

    for (const [, entry] of held) {
      const anchorAt =
        entry.anchorId === null
          ? -1
          : list.findIndex((row) => getRowId(row) === entry.anchorId)
      const at =
        entry.anchorId !== null && anchorAt !== -1
          ? anchorAt + 1
          : Math.min(entry.index, list.length)
      list.splice(at, 0, entry.row)
    }

    return list
  }, [rows, exiting, getRowId])

  // Housekeeping, whether or not `rows` changed identity: a finished exit
  // whose row the data dropped is forgotten, and an exited row that shows up
  // again after being gone (an undone delete, a refetch) becomes visible.
  // Adjusted while rendering, like the scope reset: it settles in one pass.
  if (rows && exiting.size > 0) {
    const present = new Set(rows.map(getRowId))
    let changed = false
    const next = new Map<string, ExitingRow<TData>>()

    for (const [id, entry] of exiting) {
      const isPresent = present.has(id)

      if ((entry.gone && isPresent) || (entry.done && !isPresent)) {
        changed = true
      } else if (!entry.gone && !isPresent) {
        changed = true
        next.set(id, { ...entry, gone: true })
      } else {
        next.set(id, entry)
      }
    }

    if (changed) setExiting(next)
  }

  useEffect(() => {
    if (entering.size === 0 || !rows) return

    const arrived = rows.map(getRowId).filter((id) => entering.has(id))
    if (arrived.length === 0) return

    const timer = window.setTimeout(() => {
      setEntering((current) => {
        const next = new Set(current)
        for (const id of arrived) next.delete(id)
        return next
      })
    }, ROW_MOTION_MS)

    return () => window.clearTimeout(timer)
  }, [rows, entering, getRowId])

  function exit(ids: string[]) {
    const list = displayed ?? []
    const targets = list
      .map((row, index) => ({
        id: getRowId(row),
        row,
        index,
        anchorId: index > 0 ? getRowId(list[index - 1]) : null,
      }))
      .filter(({ id }) => ids.includes(id))

    if (targets.length === 0) return

    setExiting((current) => {
      const next = new Map(current)
      for (const { id, row, index, anchorId } of targets) {
        next.set(id, { row, index, anchorId, done: false, gone: false })
      }
      return next
    })

    window.setTimeout(() => {
      setExiting((current) => {
        const next = new Map(current)
        for (const { id } of targets) {
          const entry = next.get(id)
          if (entry) next.set(id, { ...entry, done: true })
        }
        return next
      })
    }, ROW_MOTION_MS)
  }

  function enter(ids: string[]) {
    setExiting((current) => {
      if (!ids.some((id) => current.has(id))) return current
      const next = new Map(current)
      for (const id of ids) next.delete(id)
      return next
    })
    setEntering((current) => new Set([...current, ...ids]))
  }

  function motionOf(row: TData): RowMotion | undefined
  function motionOf(id: string): RowMotion | undefined
  function motionOf(rowOrId: TData | string): RowMotion | undefined {
    const id = typeof rowOrId === "string" ? rowOrId : getRowId(rowOrId)
    if (exiting.has(id)) return "exit"
    if (entering.has(id)) return "enter"
    return undefined
  }

  return { rows: displayed, exit, enter, motionOf }
}

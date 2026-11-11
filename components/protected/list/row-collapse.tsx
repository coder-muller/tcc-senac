import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

import type { RowMotion } from "./use-row-motion"

/**
 * An item of a non-table list (div/li) that collapses on exit and expands on
 * enter, like a table row. `className` styles the item itself (padding,
 * borders); the children sit inside the clipped grid that shrinks to zero.
 *
 *   <RowCollapse as="li" rowId={id} motion={motion.motionOf(row)}>…</RowCollapse>
 */
export function RowCollapse({
  as: Tag = "div",
  rowId,
  motion,
  className,
  children,
}: {
  as?: "div" | "li"
  /** Written to `data-row-id`, so `revealRow` can find the item. */
  rowId: string
  motion?: RowMotion
  className?: string
  children: ReactNode
}) {
  return (
    <Tag
      data-row-id={rowId}
      data-motion={motion}
      data-collapse-item=""
      className={cn(className)}
    >
      <div className="row-collapse">
        <div>{children}</div>
      </div>
    </Tag>
  )
}

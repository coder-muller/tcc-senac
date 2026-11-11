"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

type CategoryPanelCollapseProps = {
  open: boolean
  /** Fires once the panel has finished growing, when its size is final. */
  onOpened?: () => void
  children: ReactNode
}

/**
 * Grows and shrinks the card around the drill-down panel instead of letting it
 * snap between sizes. The height tracks the content; once the panel has
 * opened it follows the content without a transition, so rows loading as the
 * page scrolls are never clipped while the height catches up.
 */
export function CategoryPanelCollapse({
  open,
  onOpened,
  children,
}: CategoryPanelCollapseProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)
  const [isExpanded, setIsExpanded] = useState(false)
  const [isSettled, setIsSettled] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)

  if (open !== wasOpen) {
    setWasOpen(open)

    if (!open) {
      setIsExpanded(false)
      setIsSettled(false)
    }
  }

  // Expanding on the next frame guarantees the browser paints the collapsed
  // height first; without it the transition has nothing to animate from.
  useEffect(() => {
    if (!open) {
      return
    }

    const frame = requestAnimationFrame(() => setIsExpanded(true))

    return () => cancelAnimationFrame(frame)
  }, [open])

  useLayoutEffect(() => {
    const content = contentRef.current

    if (!content) {
      return
    }

    const observer = new ResizeObserver(() => setHeight(content.offsetHeight))
    observer.observe(content)

    return () => observer.disconnect()
  }, [])

  return (
    <div
      aria-hidden={!open}
      inert={!open}
      style={{ height: isExpanded ? height : 0 }}
      className={cn(
        "overflow-hidden transition-[height] duration-[260ms] ease-out-strong motion-reduce:transition-none",
        isSettled && "transition-none"
      )}
      onTransitionEnd={(event) => {
        if (event.propertyName === "height" && open) {
          setIsSettled(true)
          onOpened?.()
        }
      }}
    >
      <div
        className={cn(
          "transition-[opacity,transform] duration-[220ms] ease-out-strong motion-reduce:transform-none motion-reduce:transition-none",
          isExpanded ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0"
        )}
      >
        <div ref={contentRef}>{children}</div>
      </div>
    </div>
  )
}

"use client"

import { useRef } from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowLeft02Icon,
  ArrowRight01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogDescription,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog"

import type { GuideViewProps } from "./welcome-guide"

/** Past this many pixels sideways, a drag is a swipe and not a wobbly tap. */
const SWIPE_DISTANCE = 48
/** The outer slice of the stage on each side that steps back or forward. */
const EDGE_SHARE = 0.3

/**
 * The guide on a phone takes the whole screen, the way a story does: a row
 * of segments on top fills as you go, a swipe or a tap on either edge of the
 * stage turns the page, and the one big button sits under the thumb. Nothing
 * advances on a timer — the text is there to be read at the reader's pace.
 */
export function GuideStories({
  open,
  onClose,
  chapters,
  index,
  direction,
  goTo,
  goNext,
}: GuideViewProps) {
  const nextRef = useRef<HTMLButtonElement>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  // A swipe ends with a click on whatever it started on; this swallows it.
  const swiped = useRef(false)
  const chapter = chapters[index]
  const isLast = index === chapters.length - 1

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogPortal>
        <DialogPrimitive.Popup
          initialFocus={nextRef}
          onPointerDown={(event) => {
            start.current = { x: event.clientX, y: event.clientY }
            swiped.current = false
          }}
          onPointerUp={(event) => {
            if (!start.current) return

            const dx = event.clientX - start.current.x
            const dy = event.clientY - start.current.y
            start.current = null

            if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy)) {
              return
            }

            swiped.current = true

            if (dx < 0) goNext()
            else goTo(index - 1)
          }}
          className={cn(
            // Large text can outgrow a short screen; then the whole story scrolls
            // and the stage holds a usable height instead of collapsing.
            "fixed inset-0 z-50 flex touch-pan-y flex-col overflow-y-auto overscroll-contain bg-background text-foreground outline-none",
            "transition-[opacity,translate] duration-300 ease-out-strong data-starting-style:translate-y-6 data-starting-style:opacity-0",
            "data-ending-style:translate-y-3 data-ending-style:opacity-0 data-ending-style:duration-150",
            "motion-reduce:data-ending-style:translate-y-0 motion-reduce:data-starting-style:translate-y-0"
          )}
        >
          <div className="flex shrink-0 flex-col gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <ol aria-label="Capítulos do guia" className="flex gap-1">
              {chapters.map((item, itemIndex) => (
                <li
                  key={item.key}
                  aria-current={itemIndex === index ? "step" : undefined}
                  className="h-[3px] flex-1 overflow-hidden rounded-full bg-foreground/12"
                >
                  <span
                    className={cn(
                      "block h-full origin-left rounded-full bg-foreground transition-transform duration-300 ease-out-strong motion-reduce:transition-none",
                      itemIndex <= index ? "scale-x-100" : "scale-x-0"
                    )}
                  />
                  <span className="sr-only">{`Capítulo ${itemIndex + 1}: ${item.label}`}</span>
                </li>
              ))}
            </ol>
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-baseline gap-1.5 text-sm">
                <span className="truncate font-medium">{chapter.label}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {index + 1} de {chapters.length}
                </span>
              </span>
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                className="-mr-2.5 h-9 text-muted-foreground"
              >
                Pular
              </Button>
            </div>
          </div>

          {/* The stage doubles as the page edge: its outer thirds turn the
              page, and the middle is left to look at. */}
          <div
            className="relative min-h-72 flex-1 px-4 pt-2 pb-5"
            onClick={(event) => {
              if (swiped.current) return

              const rect = event.currentTarget.getBoundingClientRect()
              const share = (event.clientX - rect.left) / rect.width

              if (share < EDGE_SHARE) goTo(index - 1)
              if (share > 1 - EDGE_SHARE) goNext()
            }}
          >
            <div
              key={chapter.key}
              className={cn(
                "h-full motion-reduce:animate-step-fade",
                direction === "forward"
                  ? "animate-step-forward"
                  : "animate-step-back"
              )}
            >
              {chapter.scene()}
            </div>
          </div>

          <div
            key={`${chapter.key}-text`}
            className="flex min-h-40 shrink-0 flex-col gap-2 px-5"
          >
            <DialogTitle className="animate-rise font-heading text-[1.375rem] leading-tight font-semibold tracking-tight text-balance motion-reduce:animate-quiet-fade">
              {chapter.title}
            </DialogTitle>
            <DialogDescription className="animate-rise text-[0.9375rem] leading-relaxed text-pretty [animation-delay:60ms] motion-reduce:animate-quiet-fade">
              {chapter.body}
            </DialogDescription>
          </div>

          <div className="flex shrink-0 gap-2 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <Button
              type="button"
              variant="outline"
              aria-label="Capítulo anterior"
              disabled={index === 0}
              onClick={() => goTo(index - 1)}
              className="size-11 shrink-0"
            >
              <HugeiconsIcon icon={ArrowLeft02Icon} strokeWidth={2} />
            </Button>
            <Button
              ref={nextRef}
              type="button"
              onClick={goNext}
              className="h-11 flex-1 text-[0.9375rem]"
            >
              {isLast ? (
                <HugeiconsIcon
                  icon={Tick02Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
              ) : null}
              {isLast ? "Começar a usar" : "Continuar"}
              {isLast ? null : (
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  strokeWidth={2}
                  data-icon="inline-end"
                />
              )}
            </Button>
          </div>
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  )
}

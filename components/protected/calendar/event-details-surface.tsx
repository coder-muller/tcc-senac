"use client"

import type { ReactNode } from "react"

import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Sheet, SheetContent } from "@/components/ui/sheet"

type EventDetailsSurfaceProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Lets the content read `--event-accent` for the event's own colour. */
  tone: string
  children: ReactNode
  footer?: ReactNode
}

/**
 * Where an event opens: a centred dialog with a pointer, a sheet rising from
 * the bottom edge on a phone, where the thumb already is. Same content in
 * both; only the frame changes.
 */
export function EventDetailsSurface({
  open,
  onOpenChange,
  tone,
  children,
  footer,
}: EventDetailsSurfaceProps) {
  const isMobile = useIsMobile()

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          data-event-tone={tone}
          className={cn(
            "max-h-[88dvh] gap-0 rounded-t-3xl border-t-0 pb-[env(safe-area-inset-bottom)]",
            // The drawer curve, travelling its own height, so it reads as
            // rising from the edge rather than fading in place.
            "duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]",
            "data-[side=bottom]:data-ending-style:translate-y-full data-[side=bottom]:data-starting-style:translate-y-full",
            "motion-reduce:data-[side=bottom]:data-ending-style:translate-y-0 motion-reduce:data-[side=bottom]:data-starting-style:translate-y-0"
          )}
        >
          <div className="min-h-0 overflow-y-auto overscroll-contain">
            {children}
          </div>
          {footer}
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        data-event-tone={tone}
        className="flex max-h-[calc(100dvh-4rem)] flex-col gap-0 overflow-hidden rounded-2xl p-0 duration-150 sm:max-w-md"
      >
        {/* A long note scrolls here, so the footer actions stay on screen. */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {children}
        </div>
        {footer}
      </DialogContent>
    </Dialog>
  )
}

"use client"

import type { ComponentProps, ReactNode } from "react"
import type { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"

import { useIsMobile } from "@/hooks/use-mobile"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer"

type EventDetailsSurfaceProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Lets the content read `--event-accent` for the event's own colour. */
  tone: string
  children: ReactNode
  footer?: ReactNode
}

/**
 * Where an event opens: a centred dialog with a pointer, a drawer rising from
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
      // The drawer's change details are a superset of the dialog's.
      <Drawer
        open={open}
        onOpenChange={
          onOpenChange as DrawerPrimitive.Root.Props["onOpenChange"]
        }
      >
        <DrawerContent
          size="auto"
          data-event-tone={tone}
          className="pb-[env(safe-area-inset-bottom)]"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {children}
          </div>
          {footer}
        </DrawerContent>
      </Drawer>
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

// The content sits in a Drawer on a phone and a Dialog elsewhere, and each
// primitive's parts only work inside its own root.
export function EventDetailsTitle(props: ComponentProps<typeof DialogTitle>) {
  const isMobile = useIsMobile()

  return isMobile ? (
    <DrawerTitle {...(props as DrawerPrimitive.Title.Props)} />
  ) : (
    <DialogTitle {...props} />
  )
}

export function EventDetailsDescription(
  props: ComponentProps<typeof DialogDescription>
) {
  const isMobile = useIsMobile()

  return isMobile ? (
    <DrawerDescription {...(props as DrawerPrimitive.Description.Props)} />
  ) : (
    <DialogDescription {...props} />
  )
}

export function EventDetailsClose(props: ComponentProps<typeof DialogClose>) {
  const isMobile = useIsMobile()

  return isMobile ? (
    <DrawerClose {...(props as DrawerPrimitive.Close.Props)} />
  ) : (
    <DialogClose {...props} />
  )
}

"use client"

import * as React from "react"
import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"

import { cn } from "@/lib/utils"

function Drawer({ ...props }: DrawerPrimitive.Root.Props) {
  return <DrawerPrimitive.Root data-slot="drawer" {...props} />
}

function DrawerTrigger({ ...props }: DrawerPrimitive.Trigger.Props) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />
}

function DrawerClose({ ...props }: DrawerPrimitive.Close.Props) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />
}

function DrawerOverlay({
  className,
  ...props
}: DrawerPrimitive.Backdrop.Props) {
  return (
    <DrawerPrimitive.Backdrop
      data-slot="drawer-overlay"
      className={cn(
        // Fades with the swipe, so letting go halfway shows how close it was.
        "fixed inset-0 z-50 min-h-dvh bg-black/20 opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-300 ease-drawer data-ending-style:pointer-events-none data-ending-style:opacity-0 data-ending-style:duration-[calc(var(--drawer-swipe-strength)*300ms)] data-starting-style:opacity-0 data-swiping:duration-0 supports-backdrop-filter:backdrop-blur-xs",
        // iOS 26+: covers the whole visible viewport, toolbars included.
        "supports-[-webkit-touch-callout:none]:absolute",
        className
      )}
      {...props}
    />
  )
}

/**
 * A sheet that rises from the bottom and leaves with a swipe down. A drawer
 * opened from inside another stacks on it: the one behind lifts and shrinks a
 * little, and its content dims away.
 *
 * The sheet never moves for the keyboard. Safari reports the keyboard only
 * after it finished rising, so a sheet that follows it lags, overshoots and
 * cuts its title. A form takes `size="full"` instead, the keyboard covers the
 * bottom, and the keyboard provider focuses the field without the page pan,
 * pins the page where it was, and scrolls the sheet's own body to the field.
 */
function DrawerContent({
  className,
  children,
  size = "auto",
  ...props
}: DrawerPrimitive.Popup.Props & {
  /** `full` fills the screen but a strip on top, for sheets with a text field. */
  size?: "auto" | "full"
}) {
  return (
    <DrawerPrimitive.VirtualKeyboardProvider>
      <DrawerPrimitive.Portal>
        <DrawerOverlay />
        <DrawerPrimitive.Viewport
          data-slot="drawer-viewport"
          className="fixed inset-0 z-50"
        >
          <DrawerPrimitive.Popup
            data-slot="drawer-popup"
            data-size={size}
            className={cn(
              // Base.
              "group/drawer-popup fixed inset-x-0 bottom-0 z-50 flex max-h-[calc(100dvh-4rem)] min-h-0 flex-col rounded-t-3xl bg-popover text-sm text-popover-foreground ring-1 ring-foreground/10 outline-none",
              "origin-bottom transform-[translate3d(0,var(--translate-y),0)_scale(var(--stack-scale))] will-change-transform",
              "transition-transform duration-300 ease-drawer",
              "data-[size=full]:h-[calc(100dvh-1rem-env(safe-area-inset-top))] data-[size=full]:max-h-none",
              // Bleed: swiping up past the top shows more sheet, not the page.
              "after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-(--bleed) after:bg-popover",
              // Stack.
              "[--bleed:3rem] [--peek:0.75rem] [--stack-height:var(--drawer-frontmost-height,var(--drawer-height,0px))] [--stack-peek-offset:max(0px,calc((var(--nested-drawers)-var(--stack-progress))*var(--peek)))] [--stack-progress:clamp(0,var(--drawer-swipe-progress),1)] [--stack-scale-base:max(0,calc(1-(var(--nested-drawers)*var(--stack-step))))] [--stack-scale:clamp(0,calc(var(--stack-scale-base)+(var(--stack-step)*var(--stack-progress))),1)] [--stack-shrink:calc(1-var(--stack-scale))] [--stack-step:0.05]",
              "[--translate-y:calc(var(--drawer-snap-point-offset,0px)+var(--drawer-swipe-movement-y)-var(--stack-peek-offset)-(var(--stack-shrink)*var(--stack-height)))]",
              "data-nested-drawer-open:h-(--stack-height)! data-nested-drawer-open:overflow-hidden",
              // Enter and exit travel the sheet's own height; a flick leaves as
              // fast as it was thrown.
              "[--closed-transform:translate3d(0,calc(100%+2px),0)] data-ending-style:transform-(--closed-transform) data-starting-style:transform-(--closed-transform)",
              "data-ending-style:duration-[calc(var(--drawer-swipe-strength)*300ms)] data-nested-drawer-swiping:duration-0 data-ending-style:data-nested-drawer-swiping:duration-[calc(var(--drawer-swipe-strength)*300ms)] data-swiping:duration-0 data-swiping:select-none data-ending-style:data-swiping:duration-[calc(var(--drawer-swipe-strength)*300ms)]",
              // Reduced motion: a fade in place, no travel.
              "motion-reduce:transition-opacity motion-reduce:data-ending-style:transform-none motion-reduce:data-ending-style:opacity-0 motion-reduce:data-starting-style:transform-none motion-reduce:data-starting-style:opacity-0",
              className
            )}
            {...props}
          >
            <div
              aria-hidden
              className="flex h-5 shrink-0 cursor-grab items-center justify-center transition-opacity duration-200 group-data-nested-drawer-open/drawer-popup:opacity-0 group-data-nested-drawer-swiping/drawer-popup:opacity-100 active:cursor-grabbing"
            >
              <div className="h-1 w-9 rounded-full bg-muted-foreground/25" />
            </div>
            <DrawerPrimitive.Content
              data-slot="drawer-content"
              className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[inherit] transition-opacity duration-200 group-data-nested-drawer-open/drawer-popup:opacity-0 group-data-nested-drawer-swiping/drawer-popup:opacity-100"
            >
              {children}
            </DrawerPrimitive.Content>
          </DrawerPrimitive.Popup>
        </DrawerPrimitive.Viewport>
      </DrawerPrimitive.Portal>
    </DrawerPrimitive.VirtualKeyboardProvider>
  )
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-header"
      className={cn("flex shrink-0 flex-col gap-1 px-5 pt-1 pb-3", className)}
      {...props}
    />
  )
}

function DrawerTitle({ className, ...props }: DrawerPrimitive.Title.Props) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn(
        "font-heading text-base leading-none font-medium",
        className
      )}
      {...props}
    />
  )
}

function DrawerDescription({
  className,
  ...props
}: DrawerPrimitive.Description.Props) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn("text-sm text-pretty text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerOverlay,
  DrawerTitle,
  DrawerTrigger,
}

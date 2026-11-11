"use client"

import * as React from "react"
import type { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"
import type { Popover as PopoverPrimitive } from "@base-ui/react/popover"

import { useIsMobile } from "@/hooks/use-mobile"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

const ResponsivePopoverContext = React.createContext(false)

/**
 * A popover under its field on a desktop, a sheet of its own on a phone. A
 * list under the field would end up behind the keyboard there, and its rows
 * are too small to tap.
 */
function ResponsivePopover({ ...props }: PopoverPrimitive.Root.Props) {
  const isMobile = useIsMobile()

  return (
    <ResponsivePopoverContext.Provider value={isMobile}>
      {isMobile ? (
        <Drawer {...(props as unknown as DrawerPrimitive.Root.Props)} />
      ) : (
        <Popover {...props} />
      )}
    </ResponsivePopoverContext.Provider>
  )
}

function ResponsivePopoverTrigger({
  ...props
}: PopoverPrimitive.Trigger.Props) {
  const isMobile = React.useContext(ResponsivePopoverContext)

  if (isMobile) {
    return (
      <DrawerTrigger {...(props as unknown as DrawerPrimitive.Trigger.Props)} />
    )
  }

  return <PopoverTrigger {...props} />
}

type ResponsivePopoverContentProps = React.ComponentProps<
  typeof PopoverContent
> & {
  /** Heads the sheet on a phone; the field's own label. */
  title: string
  description?: string
  /** For the sheet only, as `className` styles the popover. */
  sheetClassName?: string
  /** `full` for a list with a search field, so the keyboard leaves room. */
  sheetSize?: "auto" | "full"
}

function ResponsivePopoverContent({
  title,
  description,
  sheetClassName,
  sheetSize,
  className,
  children,
  ...props
}: ResponsivePopoverContentProps) {
  const isMobile = React.useContext(ResponsivePopoverContext)

  if (!isMobile) {
    return (
      <PopoverContent className={className} {...props}>
        {children}
      </PopoverContent>
    )
  }

  // Focus stays where it was as the sheet opens, so the keyboard waits for a
  // field to be tapped instead of racing the sheet up.
  return (
    <DrawerContent
      initialFocus={false}
      size={sheetSize}
      className={sheetClassName}
    >
      <DrawerHeader>
        <DrawerTitle>{title}</DrawerTitle>
        {description ? (
          <DrawerDescription>{description}</DrawerDescription>
        ) : null}
      </DrawerHeader>
      <div
        data-slot="responsive-popover-body"
        className="flex min-h-0 flex-1 flex-col px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        {children}
      </div>
    </DrawerContent>
  )
}

export { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger }

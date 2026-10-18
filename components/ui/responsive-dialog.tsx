"use client"

import * as React from "react"
import type { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import type { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"

import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer"

type ResponsiveDialogContextValue = {
  isMobile: boolean
  open: boolean | undefined
}

const ResponsiveDialogContext =
  React.createContext<ResponsiveDialogContextValue | null>(null)

function useResponsiveDialog() {
  const context = React.useContext(ResponsiveDialogContext)

  if (!context) {
    throw new Error("ResponsiveDialog parts must be used within one.")
  }

  return context
}

/**
 * A dialog on a desktop, a sheet from the bottom on a phone. Same props and
 * parts as Dialog, so a form moves over by swapping the imports.
 */
function ResponsiveDialog({ children, ...props }: DialogPrimitive.Root.Props) {
  const isMobile = useIsMobile()
  const value = React.useMemo(
    () => ({ isMobile, open: props.open }),
    [isMobile, props.open]
  )

  return (
    <ResponsiveDialogContext.Provider value={value}>
      {isMobile ? (
        // The drawer's change details carry its own reasons ("swipe"), a
        // superset the dialog handlers read just the same.
        <Drawer {...(props as unknown as DrawerPrimitive.Root.Props)}>
          {children}
        </Drawer>
      ) : (
        <Dialog {...props}>{children}</Dialog>
      )}
    </ResponsiveDialogContext.Provider>
  )
}

/**
 * The parent usually clears what the form edits as it closes, so the title
 * would flip from "Editar" to "Novo" while the sheet slides away. What was on
 * screen at the last open render stays until it is gone.
 */
function useHeldWhileClosing(children: React.ReactNode, open?: boolean) {
  const [held, setHeld] = React.useState(children)

  if (open !== false && held !== children) {
    setHeld(children)
  }

  return open === false ? held : children
}

function ResponsiveDialogContent({
  className,
  children,
  showCloseButton,
  ...props
}: React.ComponentProps<typeof DialogContent>) {
  const { isMobile, open } = useResponsiveDialog()
  const content = useHeldWhileClosing(children, open)

  if (!isMobile) {
    return (
      <DialogContent
        className={className}
        showCloseButton={showCloseButton}
        {...props}
      >
        {content}
      </DialogContent>
    )
  }

  // The handle, the swipe and the backdrop close it, so no corner X. The body
  // scrolls on its own and the footer sticks to its bottom edge.
  return (
    <DrawerContent {...(props as DrawerPrimitive.Popup.Props)}>
      <div
        data-slot="responsive-dialog-body"
        className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-5 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))] in-data-[keyboard=open]:pb-5"
      >
        {content}
      </div>
    </DrawerContent>
  )
}

function ResponsiveDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return <DialogHeader className={className} {...props} />
}

function ResponsiveDialogFooter({
  className,
  ...props
}: React.ComponentProps<typeof DialogFooter>) {
  const { isMobile } = useResponsiveDialog()

  return (
    <DialogFooter
      className={cn(
        isMobile &&
          // Pinned to the bottom of the scrolling body, over the body's own
          // bottom padding, with a fade so the fields slip under it.
          "sticky bottom-0 z-10 -mx-5 -mb-[max(1.25rem,env(safe-area-inset-bottom))] flex-col-reverse bg-popover px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-5 before:bg-linear-to-t before:from-popover before:to-transparent in-data-[keyboard=open]:-mb-5 in-data-[keyboard=open]:pb-5 *:data-[slot=button]:h-11 sm:flex-col-reverse",
        className
      )}
      {...props}
    />
  )
}

function ResponsiveDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogTitle>) {
  const { isMobile } = useResponsiveDialog()

  if (isMobile) {
    return (
      <DrawerTitle
        className={className}
        {...(props as DrawerPrimitive.Title.Props)}
      />
    )
  }

  return <DialogTitle className={className} {...props} />
}

function ResponsiveDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogDescription>) {
  const { isMobile } = useResponsiveDialog()

  if (isMobile) {
    return (
      <DrawerDescription
        className={className}
        {...(props as DrawerPrimitive.Description.Props)}
      />
    )
  }

  return <DialogDescription className={className} {...props} />
}

export {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  useResponsiveDialog,
}

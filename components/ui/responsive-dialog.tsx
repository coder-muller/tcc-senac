"use client"

import * as React from "react"
import type { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import type { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"
import { ArrowLeft02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer"

type ResponsiveDialogBarSubmit = {
  /** The action's name, e.g. "Salvar", "Continuar". */
  label: string
  /** Shorter text for the phone bar when `label` is long. */
  shortLabel?: string
  /** Id of the form to submit; without it, `onClick` runs instead. */
  form?: string
  onClick?: () => void
  pending?: boolean
  disabled?: boolean
}

type ResponsiveDialogBar = {
  title: React.ReactNode
  submit: ResponsiveDialogBarSubmit
  /** Swaps "Cancelar" for "Voltar", on the steps after the first. */
  onBack?: () => void
  /** Disables Cancelar/Voltar while saving. */
  pending?: boolean
}

type ResponsiveDialogContentProps = React.ComponentProps<
  typeof DialogContent
> & {
  /** Phone only: `full` fills the screen, for a form with text fields. */
  size?: "auto" | "full"
  /** Phone only: actions move to a top bar and the footer is not drawn. */
  bar?: ResponsiveDialogBar
}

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

// True inside a sheet whose top bar owns the title and the actions.
const ResponsiveDialogBarContext = React.createContext(false)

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
function useHeldWhileClosing<T>(
  value: T,
  open?: boolean,
  isEqual: (a: T, b: T) => boolean = Object.is
) {
  const [held, setHeld] = React.useState(value)

  if (open !== false && !isEqual(held, value)) {
    setHeld(value)
  }

  return open === false ? held : value
}

// Handlers are left out: they only matter while the sheet is open.
function sameBar(
  a: ResponsiveDialogBar | undefined,
  b: ResponsiveDialogBar | undefined
) {
  if (!a || !b) return a === b

  return (
    a.title === b.title &&
    a.pending === b.pending &&
    Boolean(a.onBack) === Boolean(b.onBack) &&
    a.submit.label === b.submit.label &&
    a.submit.shortLabel === b.submit.shortLabel &&
    a.submit.form === b.submit.form &&
    a.submit.pending === b.submit.pending &&
    a.submit.disabled === b.submit.disabled &&
    Boolean(a.submit.onClick) === Boolean(b.submit.onClick)
  )
}

function ResponsiveDialogTopBar({
  bar,
  closing,
}: {
  bar: ResponsiveDialogBar
  closing: boolean
}) {
  const { title, submit, onBack, pending } = bar
  const submitPending = submit.pending ?? false

  return (
    <div
      data-slot="responsive-dialog-bar"
      // The held bar carries the handlers of its last open render, so it
      // takes no taps while the sheet slides away.
      inert={closing}
      className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 border-b px-3 pb-2"
    >
      {onBack ? (
        <Button
          type="button"
          variant="ghost"
          className="justify-self-start"
          disabled={pending}
          onClick={onBack}
        >
          <HugeiconsIcon icon={ArrowLeft02Icon} strokeWidth={2} />
          Voltar
        </Button>
      ) : (
        <DrawerClose
          disabled={pending}
          render={
            <Button
              type="button"
              variant="ghost"
              className="justify-self-start"
            />
          }
        >
          Cancelar
        </DrawerClose>
      )}
      <DrawerTitle className="line-clamp-2 max-w-[45vw] text-center leading-tight text-balance">
        {title}
      </DrawerTitle>
      <Button
        type={submit.form ? "submit" : "button"}
        form={submit.form}
        className="justify-self-end"
        disabled={submit.disabled || submitPending}
        onClick={submit.form ? undefined : submit.onClick}
      >
        {submitPending ? <Spinner /> : null}
        {submit.shortLabel ?? submit.label}
      </Button>
    </div>
  )
}

function ResponsiveDialogContent({
  className,
  children,
  showCloseButton,
  size,
  bar: barProp,
  ...props
}: ResponsiveDialogContentProps) {
  const { isMobile, open } = useResponsiveDialog()
  const content = useHeldWhileClosing(children, open)
  const bar = useHeldWhileClosing(barProp, open, sameBar)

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

  // The handle, the swipe and the backdrop close it, so no corner X. With a
  // bar the actions sit on top, out of the keyboard's way; without one the
  // footer sticks to the bottom edge of the scrolling body.
  return (
    <DrawerContent
      size={size ?? (bar ? "full" : "auto")}
      {...(props as DrawerPrimitive.Popup.Props)}
    >
      <ResponsiveDialogBarContext.Provider value={Boolean(bar)}>
        {bar ? (
          <ResponsiveDialogTopBar bar={bar} closing={open === false} />
        ) : null}
        <div
          data-slot="responsive-dialog-body"
          className={cn(
            "flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-5",
            bar
              ? "pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
              : "pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))] has-data-[slot=dialog-footer]:pb-0!"
          )}
        >
          {content}
        </div>
      </ResponsiveDialogBarContext.Provider>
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
  const hasBar = React.useContext(ResponsiveDialogBarContext)

  if (isMobile && hasBar) return null

  return (
    <DialogFooter
      className={cn(
        isMobile &&
          // Pinned to the bottom of the scrolling body, which drops its own
          // bottom padding for it: a sticky box stops short of the padding,
          // and the fields would show through underneath.
          "sticky bottom-0 z-10 -mx-5 flex-col-reverse bg-popover px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] *:data-[slot=button]:h-11 sm:flex-col-reverse",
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
  const hasBar = React.useContext(ResponsiveDialogBarContext)

  // The top bar owns the title.
  if (isMobile && hasBar) return null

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
  type ResponsiveDialogBar,
  type ResponsiveDialogBarSubmit,
  type ResponsiveDialogContentProps,
}

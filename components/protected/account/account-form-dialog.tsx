"use client"

import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  type ResponsiveDialogBarSubmit,
} from "@/components/ui/responsive-dialog"
import { Spinner } from "@/components/ui/spinner"

type AccountFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  pending: boolean
  /** Phone top bar. */
  title: string
  submit: ResponsiveDialogBarSubmit
  onBack?: () => void
  children: ReactNode
}

/** The frame the account dialogs share: sheet on a phone, footer on desktop. */
export function AccountFormDialog({
  open,
  onOpenChange,
  pending,
  title,
  submit,
  onBack,
  children,
}: AccountFormDialogProps) {
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next, eventDetails) => {
        // A swipe or the backdrop would drop the request halfway.
        if (!next && pending) {
          eventDetails.cancel()
          return
        }

        onOpenChange(next)
      }}
    >
      <ResponsiveDialogContent
        className="sm:max-w-sm"
        bar={{ title, submit: { ...submit, pending }, onBack, pending }}
      >
        {children}
        <ResponsiveDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type={submit.form ? "submit" : "button"}
            form={submit.form}
            className="rounded-md"
            disabled={submit.disabled || pending}
            aria-busy={pending}
            onClick={submit.form ? undefined : submit.onClick}
          >
            {pending ? <Spinner data-icon="inline-start" /> : null}
            {submit.label}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

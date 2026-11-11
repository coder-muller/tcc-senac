"use client"

import { useId, useState } from "react"

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { useIsMobile } from "@/hooks/use-mobile"
import { CreateOrganizationForm } from "@/components/protected/organizations/create-organization-form"

type CreateOrganizationDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateOrganizationDialog({
  open,
  onOpenChange,
}: CreateOrganizationDialogProps) {
  const isMobile = useIsMobile()
  const formId = useId()
  const [isPending, setIsPending] = useState(false)

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next, eventDetails) => {
        // A swipe or the backdrop would drop the request halfway.
        if (!next && isPending) {
          eventDetails.cancel()
          return
        }

        onOpenChange(next)
      }}
    >
      <ResponsiveDialogContent
        className="sm:max-w-sm"
        bar={{
          title: "Criar empresa",
          submit: {
            label: "Criar",
            form: formId,
            pending: isPending,
            disabled: isPending,
          },
          pending: isPending,
        }}
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Criar empresa</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Um novo espaço de trabalho para sua equipe.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <CreateOrganizationForm
          autoFocus={!isMobile}
          formId={formId}
          hideSubmit={isMobile}
          onPendingChange={setIsPending}
          onSuccess={() => onOpenChange(false)}
        />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

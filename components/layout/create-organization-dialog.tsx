"use client"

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
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="sm:max-w-sm">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Criar empresa</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Um novo espaço de trabalho para sua equipe.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <CreateOrganizationForm
          autoFocus={!isMobile}
          onSuccess={() => onOpenChange(false)}
        />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

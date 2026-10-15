"use client"
import { toast } from "sonner"

import { useDeleteOrganization } from "@/hooks/use-organization-settings"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { HugeiconsIcon } from "@hugeicons/react"
import { AlertCircleIcon, Delete02Icon } from "@hugeicons/core-free-icons"

type DeleteOrganizationCardProps = {
  organizationId: string
  organizationName: string
}

export function DeleteOrganizationCard({
  organizationId,
  organizationName,
}: DeleteOrganizationCardProps) {
  const deleteOrganization = useDeleteOrganization()
  const isDeleting = deleteOrganization.isPending

  function handleDelete() {
    if (isDeleting) return

    deleteOrganization.mutate(
      { organizationId, confirmation: organizationName },
      {
        onSuccess: () => {
          toast.success("Empresa excluída")
          window.location.assign("/dashboard")
        },
        onError: (error) => {
          toast.error("Não foi possível excluir a empresa", {
            description:
              error.message ||
              "Tente novamente mais tarde. Se o problema persistir, contate o suporte.",
          })
        },
      }
    )
  }

  return (
    <Card className="ring-destructive/25">
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-medium">Excluir empresa</p>
          <p className="text-sm text-pretty text-muted-foreground">
            Remove todos os dados da empresa de forma permanente e tira o acesso
            de todos os membros.
          </p>
        </div>
        <CustomAlertDialog
          trigger={
            <Button variant="destructive" className="shrink-0">
              <HugeiconsIcon
                icon={Delete02Icon}
                strokeWidth={2}
                data-icon="inline-start"
              />
              Excluir empresa
            </Button>
          }
          title={`Excluir ${organizationName}?`}
          description="Esta ação não pode ser desfeita."
          confirmation={organizationName}
          confirmLabel="Excluir empresa"
          pendingLabel="Excluindo..."
          isPending={isDeleting}
          onConfirm={handleDelete}
        >
          <Alert variant="destructive">
            <HugeiconsIcon icon={AlertCircleIcon} strokeWidth={2} />
            <AlertTitle>Esta ação é irreversível</AlertTitle>
            <AlertDescription>
              Todos os dados da empresa serão removidos permanentemente e todos
              os membros perderão o acesso.
            </AlertDescription>
          </Alert>
        </CustomAlertDialog>
      </CardContent>
    </Card>
  )
}

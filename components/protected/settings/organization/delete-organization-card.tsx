"use client"

import { AlertTriangleIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { useDeleteOrganization } from "@/hooks/use-organization-settings"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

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
          toast.success("Organização deletada com sucesso!")
          window.location.assign("/dashboard")
        },
        onError: (error) => {
          toast.error("Falha ao deletar organização", {
            description:
              error.message ||
              "Tente novamente mais tarde. Se o problema persistir, contate o suporte.",
          })
        },
      }
    )
  }

  return (
    <Card className="ring-destructive/30">
      <CardHeader>
        <CardTitle className="text-destructive">Zona de perigo</CardTitle>
        <CardDescription>
          Deletar a organização remove permanentemente todos os dados e o acesso
          de todos os membros.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-end gap-3">
        <CustomAlertDialog
          trigger={
            <Button variant="destructive" size="sm">
              <Trash2Icon />
              Deletar organização
            </Button>
          }
          title="Deletar organização"
          description="Esta ação não pode ser desfeita."
          confirmation={organizationName}
          confirmLabel="Deletar organização"
          pendingLabel="Deletando..."
          isPending={isDeleting}
          onConfirm={handleDelete}
        >
          <Alert variant="destructive">
            <AlertTriangleIcon />
            <AlertTitle>Esta ação é irreversível</AlertTitle>
            <AlertDescription>
              Todos os dados da organização serão permanentemente removidos e
              todos os membros perderão o acesso.
            </AlertDescription>
          </Alert>
        </CustomAlertDialog>
      </CardContent>
    </Card>
  )
}

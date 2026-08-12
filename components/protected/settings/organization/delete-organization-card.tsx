"use client"

import { useState } from "react"
import { AlertTriangleIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { useDeleteOrganization } from "@/hooks/use-organization-settings"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldContent, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

type DeleteOrganizationCardProps = {
  organizationId: string
  organizationName: string
}

export function DeleteOrganizationCard({
  organizationId,
  organizationName,
}: DeleteOrganizationCardProps) {
  const deleteOrganization = useDeleteOrganization()
  const [open, setOpen] = useState(false)
  const [confirmation, setConfirmation] = useState("")

  const isDeleting = deleteOrganization.isPending
  const isConfirmed =
    confirmation.trim().toLowerCase() === organizationName.trim().toLowerCase()

  function handleOpenChange(nextOpen: boolean) {
    if (isDeleting) return
    setOpen(nextOpen)
    if (!nextOpen) {
      setConfirmation("")
    }
  }

  function handleDelete() {
    if (!isConfirmed || isDeleting) return

    deleteOrganization.mutate(
      { organizationId, confirmation },
      {
        onSuccess: () => {
          toast.success("Organização deletada com sucesso!")
          // Full navigation so the protected layout remounts with the next active org.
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
        <AlertDialog open={open} onOpenChange={handleOpenChange}>
          <AlertDialogTrigger
            render={
              <Button variant="destructive" size="sm">
                <Trash2Icon />
                Deletar organização
              </Button>
            }
          />
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Deletar organização</AlertDialogTitle>
              <AlertDialogDescription>
                Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <Alert variant="destructive">
              <AlertTriangleIcon />
              <AlertTitle>Esta ação é irreversível</AlertTitle>
              <AlertDescription>
                Todos os dados da organização serão permanentemente removidos e
                todos os membros perderão o acesso.
              </AlertDescription>
            </Alert>

            <Field>
              <FieldLabel
                htmlFor="delete-organization-confirmation"
                className="inline-block w-full"
              >
                Digite{" "}
                <span className="font-medium break-all">
                  {organizationName}
                </span>{" "}
                para confirmar
              </FieldLabel>
              <FieldContent>
                <Input
                  id="delete-organization-confirmation"
                  type="text"
                  autoComplete="off"
                  placeholder={organizationName}
                  value={confirmation}
                  disabled={isDeleting}
                  onChange={(event) => setConfirmation(event.target.value)}
                />
              </FieldContent>
            </Field>

            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>
                Cancelar
              </AlertDialogCancel>
              <Button
                variant="destructive"
                disabled={!isConfirmed || isDeleting}
                onClick={handleDelete}
              >
                {isDeleting ? <Spinner /> : null}
                {isDeleting ? "Deletando..." : "Deletar organização"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  )
}

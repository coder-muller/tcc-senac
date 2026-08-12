"use client"

import { AlertTriangleIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { useAccount } from "@/hooks/use-account"
import type { OwnedOrganization } from "@/server/account/get-owned-organizations"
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

type DangerZoneCardProps = {
  userEmail: string
  ownedOrganizations: OwnedOrganization[]
  ownedOrganizationsError?: string | null
}

export function DangerZoneCard({
  userEmail,
  ownedOrganizations,
  ownedOrganizationsError = null,
}: DangerZoneCardProps) {
  const { deleteAccountMutation } = useAccount()

  const isDeleting = deleteAccountMutation.isPending
  const hasOwnedOrganizations = ownedOrganizations.length > 0
  const canDelete = !ownedOrganizationsError

  function handleDelete() {
    if (isDeleting || !canDelete) return

    deleteAccountMutation.mutate(undefined, {
      onSuccess: () => {
        toast.success("Sua conta foi deletada com sucesso!")
      },
      onError: (error) => {
        toast.error("Falha ao deletar conta", {
          description:
            error.message ||
            "Tente novamente mais tarde. Se o problema persistir, contate o suporte.",
        })
      },
    })
  }

  return (
    <Card className="ring-destructive/30">
      <CardHeader>
        <CardTitle className="text-destructive">Zona de perigo</CardTitle>
        <CardDescription>
          Deletar sua conta remove permanentemente todos os seus dados.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-end gap-3">
        {ownedOrganizationsError ? (
          <Alert variant="destructive" className="w-full">
            <AlertTriangleIcon />
            <AlertTitle>Não foi possível preparar a exclusão</AlertTitle>
            <AlertDescription>{ownedOrganizationsError}</AlertDescription>
          </Alert>
        ) : null}

        <CustomAlertDialog
          trigger={
            <Button variant="destructive" size="sm" disabled={!canDelete}>
              <Trash2Icon />
              Deletar conta
            </Button>
          }
          title="Deletar conta"
          description="Esta ação não pode ser desfeita."
          confirmation={userEmail}
          confirmLabel="Deletar minha conta"
          pendingLabel="Deletando..."
          isPending={isDeleting}
          onConfirm={handleDelete}
        >
          <Alert variant="destructive">
            <AlertTriangleIcon />
            <AlertTitle>Esta ação é irreversível</AlertTitle>
            <AlertDescription>
              Todos os dados relacionados à sua conta serão permanentemente
              removidos.
              {hasOwnedOrganizations ? (
                <>
                  {" "}
                  As organizações abaixo, das quais você é dono, também serão
                  apagadas e os demais membros perderão o acesso.
                </>
              ) : null}
            </AlertDescription>
          </Alert>

          {hasOwnedOrganizations ? (
            <ul className="rounded-lg border bg-muted/40 px-3 py-2 text-sm">
              {ownedOrganizations.map((organization) => (
                <li
                  key={organization.id}
                  className="border-b py-1.5 last:border-b-0"
                >
                  {organization.name}
                </li>
              ))}
            </ul>
          ) : null}
        </CustomAlertDialog>
      </CardContent>
    </Card>
  )
}

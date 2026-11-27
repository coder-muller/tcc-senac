"use client"

import { useState } from "react"
import { toast } from "sonner"

import { ReauthPrompt } from "@/components/protected/account/reauth-buttons"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertDialog, AlertDialogContent } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import { useAccount } from "@/hooks/use-account"
import { isSessionFresh } from "@/lib/auth/fresh-age"
import type { OwnedOrganization } from "@/server/account/get-owned-organizations"
import { HugeiconsIcon } from "@hugeicons/react"
import { AlertCircleIcon, Delete02Icon } from "@hugeicons/core-free-icons"

type DangerZoneCardProps = {
  userEmail: string
  sessionCreatedAt: Date
  ownedOrganizations: OwnedOrganization[]
  ownedOrganizationsError?: string | null
}

export function DangerZoneCard({
  userEmail,
  sessionCreatedAt,
  ownedOrganizations,
  ownedOrganizationsError = null,
}: DangerZoneCardProps) {
  const { deleteAccountMutation } = useAccount()
  const [dialog, setDialog] = useState<"confirm" | "reauth" | null>(null)

  const isDeleting = deleteAccountMutation.isPending
  const hasOwnedOrganizations = ownedOrganizations.length > 0
  const canDelete = !ownedOrganizationsError

  function openDialog() {
    // Checked on open: the page may have stayed open past the fresh window.
    setDialog(isSessionFresh(sessionCreatedAt) ? "confirm" : "reauth")
  }

  function handleDelete() {
    if (isDeleting || !canDelete) return

    deleteAccountMutation.mutate(undefined, {
      onSuccess: () => {
        toast.success("Conta excluída")
      },
      onError: (error) => {
        // The sign-in may have aged out while the dialog was open.
        if (!isSessionFresh(sessionCreatedAt)) {
          setDialog("reauth")
          return
        }

        toast.error("Não foi possível excluir a conta", {
          description: error.message,
        })
      },
    })
  }

  return (
    <Card className="ring-destructive/25">
      <CardContent className="gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="font-medium">Excluir conta</p>
            <p className="text-sm text-pretty text-muted-foreground">
              Remove sua conta, sessões e todos os seus dados de forma
              permanente.
            </p>
          </div>
          <Button
            type="button"
            variant="destructive"
            className="shrink-0"
            disabled={!canDelete}
            onClick={openDialog}
          >
            <HugeiconsIcon
              icon={Delete02Icon}
              strokeWidth={2}
              data-icon="inline-start"
            />
            Excluir conta
          </Button>
        </div>

        {ownedOrganizationsError ? (
          <Alert variant="destructive">
            <HugeiconsIcon icon={AlertCircleIcon} strokeWidth={2} />
            <AlertTitle>Não foi possível preparar a exclusão</AlertTitle>
            <AlertDescription>{ownedOrganizationsError}</AlertDescription>
          </Alert>
        ) : null}
      </CardContent>

      <CustomAlertDialog
        open={dialog === "confirm"}
        onOpenChange={(open) => setDialog(open ? "confirm" : null)}
        title="Excluir conta permanentemente?"
        description="Esta ação não pode ser desfeita."
        confirmation={userEmail}
        confirmLabel="Excluir conta"
        pendingLabel="Excluindo..."
        isPending={isDeleting}
        onConfirm={handleDelete}
      >
        <Alert variant="destructive">
          <HugeiconsIcon icon={AlertCircleIcon} strokeWidth={2} />
          <AlertTitle>Seus dados serão removidos</AlertTitle>
          <AlertDescription>
            Sua conta, sessões e todos os dados ligados a ela serão apagados.
            {hasOwnedOrganizations ? (
              <>
                {" "}
                As empresas abaixo, das quais você é dono, também serão apagadas
                e os demais membros perderão o acesso.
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

      <AlertDialog
        open={dialog === "reauth"}
        onOpenChange={(open) => setDialog(open ? "reauth" : null)}
      >
        <AlertDialogContent>
          <ReauthPrompt action="excluir a conta" email={userEmail} />
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}

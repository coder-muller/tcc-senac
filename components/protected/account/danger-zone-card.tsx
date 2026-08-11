"use client"

import { useState } from "react"
import { AlertTriangleIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { useAccount } from "@/hooks/use-account"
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

type DangerZoneCardProps = {
  userEmail: string
}

export function DangerZoneCard({ userEmail }: DangerZoneCardProps) {
  const { deleteAccountMutation } = useAccount()
  const [open, setOpen] = useState(false)
  const [confirmation, setConfirmation] = useState("")

  const isDeleting = deleteAccountMutation.isPending
  const isConfirmed =
    confirmation.trim().toLowerCase() === userEmail.toLowerCase()

  function handleOpenChange(nextOpen: boolean) {
    if (isDeleting) return
    setOpen(nextOpen)
    if (!nextOpen) {
      setConfirmation("")
    }
  }

  function handleDelete() {
    if (!isConfirmed || isDeleting) return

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
      <CardContent className="flex justify-end">
        <AlertDialog open={open} onOpenChange={handleOpenChange}>
          <AlertDialogTrigger
            render={
              <Button variant="destructive" size="sm">
                <Trash2Icon />
                Deletar conta
              </Button>
            }
          />
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Deletar conta</AlertDialogTitle>
              <AlertDialogDescription>
                Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <Alert variant="destructive">
              <AlertTriangleIcon />
              <AlertTitle>Esta ação é irreversível</AlertTitle>
              <AlertDescription>
                Todos os dados relacionados à sua conta serão permanentemente
                removidos.
              </AlertDescription>
            </Alert>

            <Field>
              <FieldLabel
                htmlFor="delete-confirmation"
                className="inline-block w-full"
              >
                Digite{" "}
                <span className="font-medium break-all">{userEmail}</span> para
                confirmar
              </FieldLabel>
              <FieldContent>
                <Input
                  id="delete-confirmation"
                  type="text"
                  autoComplete="off"
                  placeholder={userEmail}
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
                {isDeleting ? "Deletando..." : "Deletar minha conta"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  )
}

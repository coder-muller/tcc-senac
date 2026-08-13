"use client"

import { toast } from "sonner"

import { useUpdateOrganizationSettings } from "@/hooks/use-organization-settings"
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"

type WaitingQueueSettingsCardProps = {
  waitingEnabled: boolean
}

export function WaitingQueueSettingsCard({
  waitingEnabled,
}: WaitingQueueSettingsCardProps) {
  const updateSettings = useUpdateOrganizationSettings()
  const isPending = updateSettings.isPending

  function handleCheckedChange(checked: boolean) {
    if (isPending) return

    updateSettings.mutate(
      { waitingEnabled: checked },
      {
        onSuccess: () => {
          toast.success(
            checked ? "Fila de espera ativada" : "Fila de espera desativada"
          )
        },
        onError: (error) => {
          toast.error("Não foi possível atualizar a fila de espera", {
            description: error.message,
          })
        },
      }
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fila de espera</CardTitle>
        <CardDescription>
          Marque quem já chegou como aguardando e acompanhe a fila no
          calendário.
        </CardDescription>
        <CardAction className="self-center">
          <Switch
            checked={waitingEnabled}
            disabled={isPending}
            onCheckedChange={handleCheckedChange}
            aria-label="Ativar fila de espera"
          />
        </CardAction>
      </CardHeader>
    </Card>
  )
}

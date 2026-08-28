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

type OdontogramSettingsCardProps = {
  odontogramEnabled: boolean
}

export function OdontogramSettingsCard({
  odontogramEnabled,
}: OdontogramSettingsCardProps) {
  const updateSettings = useUpdateOrganizationSettings()
  const isPending = updateSettings.isPending

  function handleCheckedChange(checked: boolean) {
    if (isPending) return

    updateSettings.mutate(
      { odontogramEnabled: checked },
      {
        onSuccess: () => {
          toast.success(
            checked
              ? "Funcionalidades odontológicas ativadas"
              : "Funcionalidades odontológicas desativadas"
          )
        },
        onError: (error) => {
          toast.error(
            "Não foi possível atualizar as funcionalidades odontológicas",
            {
              description: error.message,
            }
          )
        },
      }
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Funcionalidades odontológicas</CardTitle>
        <CardDescription>
          Ative o odontograma nos clientes para anotar dentes e faces.
        </CardDescription>
        <CardAction className="self-center">
          <Switch
            checked={odontogramEnabled}
            disabled={isPending}
            onCheckedChange={handleCheckedChange}
            aria-label="Ativar funcionalidades odontológicas"
          />
        </CardAction>
      </CardHeader>
    </Card>
  )
}

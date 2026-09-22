"use client"

import { toast } from "sonner"

import { useUpdateOrganizationSettings } from "@/hooks/use-organization-settings"
import type { OrganizationSettingsDetails } from "@/server/organizations/organization-schema"

import { OrganizationSwitchListCard } from "./organization-switch-list-card"
import { SettingsSwitchRow } from "./settings-switch-row"

type OrganizationPreferenceCardsProps = {
  settings: OrganizationSettingsDetails
}

export function OrganizationPreferenceCards({
  settings,
}: OrganizationPreferenceCardsProps) {
  const updateSettings = useUpdateOrganizationSettings()
  const isPending = updateSettings.isPending

  function updateWaiting(checked: boolean) {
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

  function updateAnamnesis(checked: boolean) {
    if (isPending) return

    updateSettings.mutate(
      { anamnesisEnabled: checked },
      {
        onSuccess: () => {
          toast.success(checked ? "Anamnese ativada" : "Anamnese desativada")
        },
        onError: (error) => {
          toast.error("Não foi possível atualizar a anamnese", {
            description: error.message,
          })
        },
      }
    )
  }

  function updateSessions(checked: boolean) {
    if (isPending) return

    updateSettings.mutate(
      { sessionsEnabled: checked },
      {
        onSuccess: () => {
          toast.success(
            checked
              ? "Pacotes de sessões ativados"
              : "Pacotes de sessões desativados"
          )
        },
        onError: (error) => {
          toast.error("Não foi possível atualizar os pacotes de sessões", {
            description: error.message,
          })
        },
      }
    )
  }

  function updateConfirmations(checked: boolean) {
    if (isPending) return

    updateSettings.mutate(
      { confirmationsEnabled: checked },
      {
        onSuccess: () => {
          toast.success(
            checked
              ? "Confirmação de eventos ativada"
              : "Confirmação de eventos desativada"
          )
        },
        onError: (error) => {
          toast.error("Não foi possível atualizar a confirmação de eventos", {
            description: error.message,
          })
        },
      }
    )
  }

  function updateOverlap(checked: boolean) {
    if (isPending) return

    updateSettings.mutate(
      { eventOverlapAllowed: checked },
      {
        onSuccess: () => {
          toast.success(
            checked
              ? "Sobreposição de eventos permitida"
              : "Sobreposição de eventos desativada"
          )
        },
        onError: (error) => {
          toast.error("Não foi possível atualizar a sobreposição", {
            description: error.message,
          })
        },
      }
    )
  }

  return (
    <>
      <OrganizationSwitchListCard
        title="Configurações"
        description="Regras da agenda desta empresa."
      >
        <SettingsSwitchRow
          title="Permitir sobreposição"
          description="Dois eventos podem ocupar o mesmo horário."
          checked={settings.eventOverlapAllowed}
          disabled={isPending}
          ariaLabel="Permitir sobreposição de eventos"
          onCheckedChange={updateOverlap}
        />
      </OrganizationSwitchListCard>

      <OrganizationSwitchListCard
        title="Funcionalidades"
        description="Recursos opcionais desta empresa."
      >
        <SettingsSwitchRow
          title="Fila de espera"
          description="Marque quem já chegou como aguardando e acompanhe a fila no calendário."
          checked={settings.waitingEnabled}
          disabled={isPending}
          ariaLabel="Ativar fila de espera"
          onCheckedChange={updateWaiting}
        />

        <SettingsSwitchRow
          title="Anamnese"
          description="Ficha clínica por cliente, com perguntas padrão e versão para imprimir e assinar."
          checked={settings.anamnesisEnabled}
          disabled={isPending}
          ariaLabel="Ativar anamnese"
          onCheckedChange={updateAnamnesis}
        />

        <SettingsSwitchRow
          title="Pacotes de sessões"
          badge="Beta"
          description="Venda um período de sessões de uma vez, com uma cobrança por sessão e pagamento em lote."
          checked={settings.sessionsEnabled}
          disabled={isPending}
          ariaLabel="Ativar pacotes de sessões"
          onCheckedChange={updateSessions}
        />

        <SettingsSwitchRow
          title="Confirmação de eventos"
          badge="Beta"
          description="Peça ao cliente que confirme o horário por um link no WhatsApp e veja quem já respondeu."
          checked={settings.confirmationsEnabled}
          disabled={isPending}
          ariaLabel="Ativar confirmação de eventos"
          onCheckedChange={updateConfirmations}
        />
      </OrganizationSwitchListCard>
    </>
  )
}

"use client"

import Link from "next/link"
import {
  CalendarCheckIn01Icon,
  ClipboardPlusIcon,
  HourglassIcon,
  Layers02Icon,
  Rows2Icon,
} from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { useUpdateOrganizationSettings } from "@/hooks/use-organization-settings"
import type { OrganizationSettingsDetails } from "@/server/organizations/organization-schema"
import { Card } from "@/components/ui/card"

import { SettingsSwitchRow } from "./settings-switch-row"

type SettingKey = keyof OrganizationSettingsDetails

/** Toast copy per setting: what turned on, what turned off, what failed. */
const settingMessages: Record<SettingKey, [string, string, string]> = {
  eventOverlapAllowed: [
    "Sobreposição de eventos permitida",
    "Sobreposição de eventos desativada",
    "a sobreposição",
  ],
  waitingEnabled: [
    "Fila de espera ativada",
    "Fila de espera desativada",
    "a fila de espera",
  ],
  anamnesisEnabled: ["Anamnese ativada", "Anamnese desativada", "a anamnese"],
  sessionsEnabled: [
    "Pacotes de sessões ativados",
    "Pacotes de sessões desativados",
    "os pacotes de sessões",
  ],
  confirmationsEnabled: [
    "Confirmação de eventos ativada",
    "Confirmação de eventos desativada",
    "a confirmação de eventos",
  ],
}

/**
 * One instance for the whole page: a failed update rolls the cached settings
 * back to its snapshot, so a second card toggling meanwhile would be undone
 * along with it. Sharing the pending state keeps the cards one at a time.
 */
export function useSettingToggle() {
  const updateSettings = useUpdateOrganizationSettings()
  const isPending = updateSettings.isPending

  function toggle(key: SettingKey, checked: boolean) {
    if (isPending) return

    const [on, off, subject] = settingMessages[key]

    updateSettings.mutate(
      { [key]: checked },
      {
        onSuccess: () => {
          toast.success(checked ? on : off)
        },
        onError: (error) => {
          toast.error(`Não foi possível atualizar ${subject}`, {
            description: error.message,
          })
        },
      }
    )
  }

  return { toggle, isPending }
}

type SettingToggle = ReturnType<typeof useSettingToggle>

type PreferenceCardProps = SettingToggle & {
  settings: OrganizationSettingsDetails
}

export function OrganizationAgendaCard({
  settings,
  toggle,
  isPending,
}: PreferenceCardProps) {
  return (
    <Card className="gap-0 py-0">
      <SettingsSwitchRow
        icon={Rows2Icon}
        title="Permitir sobreposição"
        description="Dois eventos podem ocupar o mesmo horário."
        checked={settings.eventOverlapAllowed}
        disabled={isPending}
        ariaLabel="Permitir sobreposição de eventos"
        onCheckedChange={(checked) => toggle("eventOverlapAllowed", checked)}
      />
    </Card>
  )
}

export function OrganizationFeaturesCard({
  settings,
  toggle,
  isPending,
}: PreferenceCardProps) {
  return (
    <Card className="gap-0 divide-y py-0">
      <SettingsSwitchRow
        icon={HourglassIcon}
        title="Fila de espera"
        description="Marque quem já chegou como aguardando e acompanhe a fila no calendário."
        checked={settings.waitingEnabled}
        disabled={isPending}
        ariaLabel="Ativar fila de espera"
        onCheckedChange={(checked) => toggle("waitingEnabled", checked)}
      />

      <SettingsSwitchRow
        icon={ClipboardPlusIcon}
        title="Anamnese"
        description="Ficha clínica por cliente, com perguntas padrão e versão para imprimir e assinar."
        checked={settings.anamnesisEnabled}
        disabled={isPending}
        ariaLabel="Ativar anamnese"
        onCheckedChange={(checked) => toggle("anamnesisEnabled", checked)}
      >
        <Link
          href="/settings/anamnesis"
          className="inline-flex h-7 items-center rounded-full bg-muted px-3 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted/70 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          Editar perguntas
        </Link>
      </SettingsSwitchRow>

      <SettingsSwitchRow
        icon={Layers02Icon}
        title="Pacotes de sessões"
        badge="Beta"
        description="Venda um período de sessões de uma vez, com uma cobrança por sessão e pagamento em lote."
        checked={settings.sessionsEnabled}
        disabled={isPending}
        ariaLabel="Ativar pacotes de sessões"
        onCheckedChange={(checked) => toggle("sessionsEnabled", checked)}
      />

      <SettingsSwitchRow
        icon={CalendarCheckIn01Icon}
        title="Confirmação de eventos"
        badge="Beta"
        description="Peça ao cliente que confirme o horário por um link no WhatsApp e veja quem já respondeu."
        checked={settings.confirmationsEnabled}
        disabled={isPending}
        ariaLabel="Ativar confirmação de eventos"
        onCheckedChange={(checked) => toggle("confirmationsEnabled", checked)}
      />
    </Card>
  )
}

"use client"

import { useOrganizationImportStatus } from "@/hooks/use-organization-import"
import {
  useMyOrganization,
  useOrganizationFeatureSettings,
  useOrganizationPermissions,
} from "@/hooks/use-organization-settings"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

import { SettingsPageHeader } from "../settings-page-header"
import { OrganizationPill } from "../shared/organization-pill"
import { SettingsSection } from "../shared/settings-section"
import { DeleteOrganizationCard } from "./delete-organization-card"
import { ImportOrganizationCard } from "./import-organization-card"
import { OrganizationIdentityCard } from "./organization-identity-card"
import {
  OrganizationAgendaCard,
  OrganizationFeaturesCard,
  useSettingToggle,
} from "./organization-preference-cards"

export function OrganizationSettings() {
  const { data: organization, isLoading, error } = useMyOrganization()
  const {
    data: permissions,
    isLoading: isLoadingPermissions,
    error: permissionsError,
  } = useOrganizationPermissions()
  const canUpdateOrg = permissions?.canUpdateOrg ?? false
  const {
    data: settings,
    isLoading: isLoadingSettings,
    error: settingsError,
  } = useOrganizationFeatureSettings({ enabled: canUpdateOrg })
  const { data: importStatus, isLoading: isLoadingImportStatus } =
    useOrganizationImportStatus({ enabled: canUpdateOrg })

  const settingToggle = useSettingToggle()

  // Importing only ever works into an empty organization. Once we know this
  // one has records, the section has nothing left to offer and leaves the
  // page instead of sitting there disabled. While the status is unknown it
  // stays, with its own button disabled.
  const showImport = canUpdateOrg && importStatus?.isEmpty !== false

  const header = (
    <SettingsPageHeader
      title="Empresa"
      description="Identidade, agenda e funcionalidades."
      context={<OrganizationPill />}
    />
  )

  if (
    isLoading ||
    isLoadingPermissions ||
    (canUpdateOrg && (isLoadingSettings || isLoadingImportStatus))
  ) {
    return (
      <div className="flex w-full flex-col">
        {header}
        <div className="divide-y">
          {["h-64", "h-24", "h-80"].map((height, index) => (
            <div
              key={index}
              className="grid gap-4 py-8 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-10"
            >
              <div className="flex flex-col gap-2 md:pt-1">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-4 w-44" />
              </div>
              <Skeleton className={cn("w-full rounded-xl", height)} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (
    error ||
    permissionsError ||
    (canUpdateOrg && settingsError) ||
    !organization
  ) {
    return (
      <div className="flex w-full flex-col gap-6">
        {header}
        <p className="text-sm text-muted-foreground">
          {error?.message ??
            permissionsError?.message ??
            settingsError?.message ??
            "Não foi possível carregar a empresa"}
        </p>
      </div>
    )
  }

  // Sections come and go with permissions, so the stagger counts what shows.
  let enterIndex = 1
  const nextIndex = () => ++enterIndex

  return (
    <div className="flex w-full flex-col">
      {header}

      <div className="divide-y">
        <SettingsSection
          id="organization-identity"
          index={nextIndex()}
          title="Identidade"
          description="Como a empresa aparece para quem faz parte dela."
        >
          <OrganizationIdentityCard
            organization={organization}
            canUpdate={canUpdateOrg}
          />
        </SettingsSection>

        {canUpdateOrg && settings ? (
          <>
            <SettingsSection
              id="organization-agenda"
              index={nextIndex()}
              title="Agenda"
              description="Regras que valem para todos os horários do calendário."
            >
              <OrganizationAgendaCard settings={settings} {...settingToggle} />
            </SettingsSection>

            <SettingsSection
              id="organization-features"
              index={nextIndex()}
              title="Funcionalidades"
              description="Recursos opcionais. Ligue só o que faz parte da sua rotina."
            >
              <OrganizationFeaturesCard
                settings={settings}
                {...settingToggle}
              />
            </SettingsSection>
          </>
        ) : null}

        {showImport ? (
          <SettingsSection
            id="organization-import"
            index={nextIndex()}
            title="Importar dados"
            description="Traga clientes, eventos e transações de outra empresa. Só funciona enquanto esta estiver vazia."
          >
            <ImportOrganizationCard enabled={canUpdateOrg} />
          </SettingsSection>
        ) : null}

        {permissions?.canDeleteOrg ? (
          <SettingsSection
            id="organization-danger"
            index={nextIndex()}
            title="Zona de perigo"
            description="Ações permanentes que não podem ser desfeitas."
          >
            <DeleteOrganizationCard
              organizationId={organization.id}
              organizationName={organization.name}
            />
          </SettingsSection>
        ) : null}
      </div>
    </div>
  )
}

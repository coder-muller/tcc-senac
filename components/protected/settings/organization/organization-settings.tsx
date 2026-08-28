"use client"

import type { CSSProperties } from "react"

import {
  useMyOrganization,
  useOrganizationFeatureSettings,
  useOrganizationPermissions,
} from "@/hooks/use-organization-settings"
import { Skeleton } from "@/components/ui/skeleton"

import { SettingsPageHeader } from "../settings-page-header"
import { DeleteOrganizationCard } from "./delete-organization-card"
import { OrganizationInfoForm } from "./organization-info-form"
import { OrganizationProfileCard } from "./organization-profile-card"
import { OdontogramSettingsCard } from "./odontogram-settings-card"
import { WaitingQueueSettingsCard } from "./waiting-queue-settings-card"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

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

  const header = (
    <SettingsPageHeader
      title="Organização"
      description="Nome, preferências e exclusão desta organização."
    />
  )

  if (
    isLoading ||
    isLoadingPermissions ||
    (canUpdateOrg && isLoadingSettings)
  ) {
    return (
      <div className="flex w-full flex-col gap-4">
        {header}
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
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
      <div className="flex w-full flex-col gap-4">
        {header}
        <p className="text-sm text-muted-foreground">
          {error?.message ??
            permissionsError?.message ??
            settingsError?.message ??
            "Não foi possível carregar a organização"}
        </p>
      </div>
    )
  }

  return (
    <div className="flex w-full flex-col gap-4">
      {header}

      <div className="list-enter" style={enterStyle(2)}>
        <OrganizationProfileCard
          name={organization.name}
          slug={organization.slug}
          logo={organization.logo}
        />
      </div>

      <div className="list-enter" style={enterStyle(3)}>
        <OrganizationInfoForm
          organization={organization}
          canUpdate={canUpdateOrg}
        />
      </div>

      {canUpdateOrg && settings ? (
        <div className="list-enter" style={enterStyle(4)}>
          <WaitingQueueSettingsCard waitingEnabled={settings.waitingEnabled} />
        </div>
      ) : null}

      {canUpdateOrg && settings ? (
        <div className="list-enter" style={enterStyle(5)}>
          <OdontogramSettingsCard
            odontogramEnabled={settings.odontogramEnabled}
          />
        </div>
      ) : null}

      {permissions?.canDeleteOrg ? (
        <div className="list-enter" style={enterStyle(canUpdateOrg ? 6 : 4)}>
          <DeleteOrganizationCard
            organizationId={organization.id}
            organizationName={organization.name}
          />
        </div>
      ) : null}
    </div>
  )
}

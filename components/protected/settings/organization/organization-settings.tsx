"use client"

import type { CSSProperties } from "react"

import { useOrganizationImportStatus } from "@/hooks/use-organization-import"
import {
  useMyOrganization,
  useOrganizationFeatureSettings,
  useOrganizationPermissions,
} from "@/hooks/use-organization-settings"
import { Skeleton } from "@/components/ui/skeleton"

import { SettingsPageHeader } from "../settings-page-header"
import { OrganizationPill } from "@/components/protected/settings/shared/organization-pill"
import { DeleteOrganizationCard } from "./delete-organization-card"
import { ImportOrganizationCard } from "./import-organization-card"
import { OrganizationInfoForm } from "./organization-info-form"
import { OrganizationPreferenceCards } from "./organization-preference-cards"
import { OrganizationProfileCard } from "./organization-profile-card"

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
  const { data: importStatus, isLoading: isLoadingImportStatus } =
    useOrganizationImportStatus({ enabled: canUpdateOrg })

  // Importing only ever works into an empty organization. Once we know this
  // one has records, the card has nothing left to offer and leaves the page
  // instead of sitting there disabled. While the status is unknown it stays,
  // with its own button disabled.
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
      <div className="flex w-full flex-col gap-4">
        {header}
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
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
            "Não foi possível carregar a empresa"}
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
        <div className="flex list-enter flex-col gap-4" style={enterStyle(4)}>
          <OrganizationPreferenceCards settings={settings} />
        </div>
      ) : null}

      {showImport ? (
        <div className="list-enter" style={enterStyle(5)}>
          <ImportOrganizationCard enabled={canUpdateOrg} />
        </div>
      ) : null}

      {permissions?.canDeleteOrg ? (
        <div
          className="list-enter"
          style={enterStyle(showImport ? 6 : canUpdateOrg ? 5 : 4)}
        >
          <DeleteOrganizationCard
            organizationId={organization.id}
            organizationName={organization.name}
          />
        </div>
      ) : null}
    </div>
  )
}

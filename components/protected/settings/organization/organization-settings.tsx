"use client"

import type { CSSProperties } from "react"

import {
  useMyOrganization,
  useOrganizationPermissions,
} from "@/hooks/use-organization-settings"
import { Skeleton } from "@/components/ui/skeleton"

import { DeleteOrganizationCard } from "./delete-organization-card"
import { OrganizationInfoForm } from "./organization-info-form"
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

  if (isLoading || isLoadingPermissions) {
    return (
      <div className="flex w-full flex-col gap-4">
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    )
  }

  if (error || permissionsError || !organization) {
    return (
      <p className="text-sm text-muted-foreground">
        {error?.message ??
          permissionsError?.message ??
          "Não foi possível carregar a organização"}
      </p>
    )
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="list-enter" style={enterStyle(1)}>
        <OrganizationProfileCard
          name={organization.name}
          slug={organization.slug}
          logo={organization.logo}
        />
      </div>

      <div className="list-enter" style={enterStyle(2)}>
        <OrganizationInfoForm
          organization={organization}
          canUpdate={permissions?.canUpdateOrg ?? false}
        />
      </div>

      {permissions?.canDeleteOrg ? (
        <div className="list-enter" style={enterStyle(3)}>
          <DeleteOrganizationCard
            organizationId={organization.id}
            organizationName={organization.name}
          />
        </div>
      ) : null}
    </div>
  )
}

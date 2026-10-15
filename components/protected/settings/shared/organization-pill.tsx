"use client"

import { OrgAvatar } from "@/components/layout/org-avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { useMyOrganization } from "@/hooks/use-organization-settings"

/**
 * Settings pages change the active company, not the person, so every header
 * names whose settings these are — easy to lose track of with several orgs.
 */
export function OrganizationPill() {
  const { data: organization, isLoading } = useMyOrganization()

  if (isLoading) {
    return <Skeleton className="h-6 w-32 rounded-full" />
  }

  if (!organization) return null

  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full bg-muted py-0.5 ps-0.5 pe-2.5 text-sm font-medium text-foreground">
      <OrgAvatar org={organization} className="size-5" />
      <span className="truncate">{organization.name}</span>
    </span>
  )
}

"use client"

import { AppSidebar } from "@/components/layout/app-sidebar"
import { SiteHeader } from "@/components/layout/site-header"
import type { UserMenuUser } from "@/components/layout/user-menu"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import type { OrganizationSummary } from "@/server/organizations/organization-schema"

type AppShellProps = {
  user: UserMenuUser
  organizations: OrganizationSummary[]
  activeOrganizationId: string
  defaultSidebarOpen: boolean
  children: React.ReactNode
}

export function AppShell({
  user,
  organizations,
  activeOrganizationId,
  defaultSidebarOpen,
  children,
}: AppShellProps) {
  const activeOrganization =
    organizations.find((org) => org.id === activeOrganizationId) ??
    organizations[0]!

  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen={defaultSidebarOpen}>
        <AppSidebar
          user={user}
          organizations={organizations}
          activeOrganizationId={activeOrganizationId}
        />
        <SidebarInset>
          <SiteHeader organization={activeOrganization} />
          <div className="container mx-auto flex flex-1 flex-col p-4 md:p-6">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}

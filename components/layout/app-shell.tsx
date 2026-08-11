"use client"

import { AppSidebar } from "@/components/layout/app-sidebar"
import type { UserMenuUser } from "@/components/layout/user-menu"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import type { OrganizationSummary } from "@/server/organizations/organization-schema"

type AppShellProps = {
  user: UserMenuUser
  organizations: OrganizationSummary[]
  activeOrganizationId: string
  children: React.ReactNode
}

export function AppShell({
  user,
  organizations,
  activeOrganizationId,
  children,
}: AppShellProps) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar
          user={user}
          organizations={organizations}
          activeOrganizationId={activeOrganizationId}
        />
        <SidebarInset>
          <div className="flex flex-1 flex-col p-4 md:p-6">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}

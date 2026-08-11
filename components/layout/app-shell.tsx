"use client"

import { AppSidebar } from "@/components/layout/app-sidebar"
import type { UserMenuUser } from "@/components/layout/user-menu"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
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
          <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
          </header>
          <div className="flex flex-1 flex-col p-4 md:p-6">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}

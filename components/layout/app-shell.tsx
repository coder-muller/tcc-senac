"use client"

import { usePathname } from "next/navigation"

import { AppSidebar } from "@/components/layout/app-sidebar"
import { BreadcrumbOverrideProvider } from "@/components/layout/breadcrumb-override"
import { SiteHeader } from "@/components/layout/site-header"
import type { UserMenuUser } from "@/components/layout/user-menu"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { OrganizationSummary } from "@/server/organizations/organization-schema"

type AppShellProps = {
  user: UserMenuUser
  organizations: OrganizationSummary[]
  activeOrganizationId: string
  defaultSidebarOpen: boolean
  isImpersonating: boolean
  children: React.ReactNode
}

export function AppShell({
  user,
  organizations,
  activeOrganizationId,
  defaultSidebarOpen,
  isImpersonating,
  children,
}: AppShellProps) {
  const pathname = usePathname()
  const isCalendar =
    pathname === "/calendar" || pathname.startsWith("/calendar/")
  /** The dashboard timeline runs edge to edge, so it owns its own gutters. */
  const isDashboard = pathname === "/dashboard"
  const activeOrganization =
    organizations.find((org) => org.id === activeOrganizationId) ??
    organizations[0]!

  return (
    <TooltipProvider>
      <SidebarProvider
        defaultOpen={defaultSidebarOpen}
        data-impersonating={isImpersonating ? "shell" : undefined}
        className={cn(isCalendar && "h-svh overflow-hidden")}
      >
        <AppSidebar
          user={user}
          organizations={organizations}
          activeOrganizationId={activeOrganizationId}
        />
        <SidebarInset
          className={cn("min-h-0 min-w-0", isCalendar && "overflow-hidden")}
        >
          <BreadcrumbOverrideProvider>
            <SiteHeader organization={activeOrganization} />
            <div
              className={cn(
                "flex min-h-0 min-w-0 flex-1 flex-col",
                isCalendar && "overflow-hidden",
                isDashboard && "py-4 md:py-6",
                !isCalendar && !isDashboard && "container mx-auto p-4 md:p-6"
              )}
            >
              {children}
            </div>
          </BreadcrumbOverrideProvider>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}

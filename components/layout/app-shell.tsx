"use client"

import { usePathname } from "next/navigation"

import { AppSidebar } from "@/components/layout/app-sidebar"
import { BreadcrumbOverrideProvider } from "@/components/layout/breadcrumb-override"
import { CommandPaletteProvider } from "@/components/layout/command-palette"
import { MobileDock } from "@/components/layout/mobile-dock"
import { SiteHeader } from "@/components/layout/site-header"
import type { UserMenuUser } from "@/components/layout/user-menu"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { WhatsNew } from "@/components/protected/whats-new/whats-new"
import { isPlatformAdmin } from "@/lib/auth/role-can"
import { cn } from "@/lib/utils"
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
  const pathname = usePathname()
  const isCalendar =
    pathname === "/calendar" || pathname.startsWith("/calendar/")
  /** The dashboard timeline runs edge to edge, so it owns its own gutters. */
  const isDashboard = pathname === "/dashboard"
  return (
    <TooltipProvider>
      <SidebarProvider
        defaultOpen={defaultSidebarOpen}
        className={cn(isCalendar && "h-svh overflow-clip")}
      >
        <CommandPaletteProvider isPlatformAdmin={isPlatformAdmin(user)}>
          <AppSidebar
            user={user}
            organizations={organizations}
            activeOrganizationId={activeOrganizationId}
          />
          {/* Clip, not hide, on the wrapper and the inset: a scroll container
              twice, and the header covers the calendar toolbar. */}
          <SidebarInset
            className={cn("min-h-0 min-w-0", isCalendar && "overflow-clip")}
          >
            <BreadcrumbOverrideProvider>
              <SiteHeader
                organizations={organizations}
                activeOrganizationId={activeOrganizationId}
              />
              {/* The dock floats over the bottom of the phone, so every regime
                owes it clearance; the calendar pays it inside its own scroller
                instead, because the grid is what scrolls there, not the page. */}
              <div
                // A page keeps its client state through the refresh an org
                // switch triggers, so a selection made in one organization
                // would outlive it. Another tenant is another page.
                key={activeOrganizationId}
                className={cn(
                  "flex min-h-0 min-w-0 flex-1 flex-col",
                  isCalendar && "overflow-hidden",
                  isDashboard && "py-4 pb-24 md:py-6 md:pb-6",
                  !isCalendar &&
                    !isDashboard &&
                    "container mx-auto p-4 pb-24 md:p-6 md:pb-6"
                )}
              >
                {children}
              </div>
            </BreadcrumbOverrideProvider>
          </SidebarInset>
          <MobileDock />
          {/* In the shell, not on the dashboard: a release is news wherever
              the person happens to land. */}
          <WhatsNew />
        </CommandPaletteProvider>
      </SidebarProvider>
    </TooltipProvider>
  )
}

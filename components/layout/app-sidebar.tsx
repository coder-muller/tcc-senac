"use client"

import Link from "next/link"

import { NavMain } from "@/components/layout/nav-main"
import { OrgSwitcher } from "@/components/layout/org-switcher"
import { UserMenu, type UserMenuUser } from "@/components/layout/user-menu"
import { LogoIcon } from "@/components/ui/logo-icon"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import type { OrganizationSummary } from "@/server/organizations/organization-schema"

type AppSidebarProps = {
  user: UserMenuUser
  organizations: OrganizationSummary[]
  activeOrganizationId: string
}

export function AppSidebar({
  user,
  organizations,
  activeOrganizationId,
}: AppSidebarProps) {
  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link href="/dashboard" />}
              tooltip="Moment"
            >
              <div className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
                <LogoIcon className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-heading font-semibold tracking-tight">
                  Moment
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  Agendamentos
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <OrgSwitcher
          organizations={organizations}
          activeOrganizationId={activeOrganizationId}
        />
      </SidebarHeader>
      <SidebarContent>
        <NavMain />
      </SidebarContent>
      <SidebarFooter>
        <UserMenu user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

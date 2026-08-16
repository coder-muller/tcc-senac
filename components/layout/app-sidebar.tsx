"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

import { NavMain } from "@/components/layout/nav-main"
import { OrgSwitcher } from "@/components/layout/org-switcher"
import { SidebarBrand } from "@/components/layout/sidebar-brand"
import { UserMenu, type UserMenuUser } from "@/components/layout/user-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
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
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()

  useEffect(() => {
    setOpenMobile(false)
  }, [pathname, setOpenMobile])

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="gap-2">
        <SidebarBrand />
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
    </Sidebar>
  )
}

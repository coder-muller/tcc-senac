"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

import { CommandPaletteTrigger } from "@/components/layout/command-palette"
import { InvitationsInbox } from "@/components/layout/invitations-inbox"
import { NavMain } from "@/components/layout/nav-main"
import { OrgSwitcher } from "@/components/layout/org-switcher"
import { UserMenu, type UserMenuUser } from "@/components/layout/user-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar"
import { isPlatformAdmin } from "@/lib/auth/role-can"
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
    <Sidebar collapsible="offcanvas">
      <SidebarHeader className="h-14 justify-center p-2">
        <OrgSwitcher
          organizations={organizations}
          activeOrganizationId={activeOrganizationId}
        />
      </SidebarHeader>

      <SidebarContent>
        <div className="px-2 pt-2">
          <CommandPaletteTrigger />
        </div>
        <NavMain isPlatformAdmin={isPlatformAdmin(user)} />
      </SidebarContent>

      <SidebarFooter className="flex-row items-center gap-1 border-t p-2">
        <UserMenu user={user} />
        <InvitationsInbox />
      </SidebarFooter>
    </Sidebar>
  )
}

"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

import { useCommandPalette } from "@/components/layout/command-palette"
import { InvitationsInbox } from "@/components/layout/invitations-inbox"
import { NAV_ICON, NAV_ROW, NavMain } from "@/components/layout/nav-main"
import { OrgSwitcher } from "@/components/layout/org-switcher"
import { UserMenu, type UserMenuUser } from "@/components/layout/user-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { Kbd } from "@/components/ui/kbd"
import { isPlatformAdmin } from "@/lib/auth/role-can"
import { cn } from "@/lib/utils"
import type { OrganizationSummary } from "@/server/organizations/organization-schema"
import { HugeiconsIcon } from "@hugeicons/react"
import { SearchIcon } from "@hugeicons/core-free-icons"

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
    // Folded, it keeps a rail of icons, so the menu stays one click away.
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center p-2">
        <OrgSwitcher
          organizations={organizations}
          activeOrganizationId={activeOrganizationId}
        />
      </SidebarHeader>

      <SidebarContent>
        <SidebarSearch />
        <NavMain isPlatformAdmin={isPlatformAdmin(user)} />
      </SidebarContent>

      <SidebarFooter className="flex-row items-center gap-1 border-t p-2">
        <UserMenu user={user} />
        <InvitationsInbox />
      </SidebarFooter>
    </Sidebar>
  )
}

/** A row like the ones under it rather than a field: it opens the palette,
 *  it does not take typing, so it should not look like it does. */
function SidebarSearch() {
  const { open } = useCommandPalette()

  return (
    <SidebarMenu className="px-2 pt-2">
      <SidebarMenuItem>
        <SidebarMenuButton
          className={cn(NAV_ROW, "text-sidebar-foreground/70")}
          tooltip="Buscar"
          onClick={open}
        >
          <HugeiconsIcon
            icon={SearchIcon}
            strokeWidth={2}
            className={NAV_ICON}
          />
          <span className="flex-1 rail-fade">Buscar</span>
          {/* A phone has no F to press. */}
          <Kbd className="rail-fade max-md:hidden">F</Kbd>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

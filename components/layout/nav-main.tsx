"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronRightIcon } from "lucide-react"

import { platformNav } from "@/components/layout/nav-items"
import {
  sidebarCollapseIcon,
  sidebarCollapseLabel,
} from "@/components/layout/sidebar-motion"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

function isPathActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function NavMain() {
  const pathname = usePathname()

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Menu</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {platformNav.map((item) => {
            const hasSubItems = !!item.subItems?.length
            const isItemActive = isPathActive(pathname, item.href)
            const isSubItemActive = !!item.subItems?.some((subItem) =>
              isPathActive(pathname, subItem.href)
            )
            const isRouteActive = isItemActive || isSubItemActive

            if (!hasSubItems) {
              return (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    render={<Link href={item.href} />}
                    isActive={isItemActive}
                    tooltip={item.title}
                  >
                    <item.icon />
                    <span className={sidebarCollapseLabel}>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )
            }

            return (
              <Collapsible
                key={`${item.href}:${isRouteActive ? "open" : "closed"}`}
                defaultOpen={isRouteActive}
                className="group/collapsible"
              >
                <SidebarMenuItem>
                  <CollapsibleTrigger
                    render={
                      <SidebarMenuButton
                        isActive={isRouteActive}
                        tooltip={item.title}
                      />
                    }
                  >
                    <item.icon />
                    <span className={sidebarCollapseLabel}>{item.title}</span>
                    <ChevronRightIcon
                      className={cn(
                        "ml-auto transition-transform duration-200 group-data-open/collapsible:rotate-90",
                        sidebarCollapseIcon
                      )}
                    />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {item.subItems?.map((subItem) => {
                        const isActive = isPathActive(pathname, subItem.href)

                        return (
                          <SidebarMenuSubItem key={subItem.href}>
                            <SidebarMenuSubButton
                              render={<Link href={subItem.href} />}
                              isActive={isActive}
                            >
                              <subItem.icon />
                              <span>{subItem.title}</span>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        )
                      })}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

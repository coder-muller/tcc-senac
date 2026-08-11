"use client"

import Link from "next/link"
import { PanelLeftIcon } from "lucide-react"

import { sidebarFade } from "@/components/layout/sidebar-motion"
import { LogoIcon } from "@/components/ui/logo-icon"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

export function SidebarBrand() {
  const { state, isMobile, toggleSidebar } = useSidebar()
  const isCollapsed = state === "collapsed" && !isMobile

  return (
    <div className="relative h-8">
      <div
        aria-hidden={isCollapsed}
        className={cn(
          "absolute inset-x-0 top-0 flex h-8 items-center gap-1 px-1",
          sidebarFade,
          "group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:opacity-0"
        )}
      >
        <Link
          href="/dashboard"
          tabIndex={isCollapsed ? -1 : undefined}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 py-1.5 ring-sidebar-ring outline-none focus-visible:ring-2"
        >
          <div className="flex size-6 shrink-0 items-center justify-center">
            <LogoIcon className="size-4" />
          </div>
          <span className="truncate font-heading text-sm font-semibold tracking-tight">
            Moment
          </span>
        </Link>
        <SidebarTrigger
          className="size-7 shrink-0"
          tabIndex={isCollapsed ? -1 : undefined}
        />
      </div>

      <div
        aria-hidden={!isCollapsed}
        className={cn(
          "absolute inset-0 flex items-center justify-center",
          sidebarFade,
          "pointer-events-none opacity-0",
          "group-data-[collapsible=icon]:pointer-events-auto group-data-[collapsible=icon]:opacity-100"
        )}
      >
        <SidebarMenu className="w-full">
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Alternar barra lateral"
              onClick={toggleSidebar}
              className="relative"
              aria-label="Alternar barra lateral"
              tabIndex={isCollapsed ? undefined : -1}
            >
              <LogoIcon
                className={cn(
                  "size-4",
                  sidebarFade,
                  "[@media(hover:hover)_and_(pointer:fine)]:group-hover/menu-button:opacity-0"
                )}
              />
              <PanelLeftIcon
                className={cn(
                  "pointer-events-none absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 opacity-0",
                  sidebarFade,
                  "[@media(hover:hover)_and_(pointer:fine)]:group-hover/menu-button:opacity-100"
                )}
              />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </div>
    </div>
  )
}

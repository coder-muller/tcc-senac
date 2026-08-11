"use client"

import Link from "next/link"
import { PanelLeftIcon } from "lucide-react"

import { LogoIcon } from "@/components/ui/logo-icon"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"

export function SidebarBrand() {
  const { toggleSidebar } = useSidebar()

  return (
    <>
      <div className="flex items-center gap-1 px-1 py-1 group-data-[collapsible=icon]:hidden">
        <Link
          href="/dashboard"
          className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 py-1.5 ring-sidebar-ring outline-none focus-visible:ring-2"
        >
          <div className="flex size-6 shrink-0 items-center justify-center">
            <LogoIcon className="size-4" />
          </div>
          <span className="truncate font-heading text-sm font-semibold tracking-tight">
            Moment
          </span>
        </Link>
        <SidebarTrigger className="size-7 shrink-0" />
      </div>

      <SidebarMenu className="hidden group-data-[collapsible=icon]:block">
        <SidebarMenuItem>
          <SidebarMenuButton
            tooltip="Toggle Sidebar"
            onClick={toggleSidebar}
            className="relative"
            aria-label="Toggle Sidebar"
          >
            <LogoIcon className="size-4 transition-opacity duration-150 group-hover/menu-button:opacity-0" />
            <PanelLeftIcon className="pointer-events-none absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 opacity-0 transition-opacity duration-150 group-hover/menu-button:opacity-100" />
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </>
  )
}

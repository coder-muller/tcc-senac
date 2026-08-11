"use client"

import { usePathname } from "next/navigation"

import { resolveNavItem } from "@/components/layout/nav-items"
import { SidebarTrigger } from "@/components/ui/sidebar"

export function SiteHeader() {
  const pathname = usePathname()
  const current = resolveNavItem(pathname)
  const Icon = current.icon

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b px-4 md:hidden">
      <div className="flex min-w-0 items-center gap-2">
        <Icon className="size-4 shrink-0" aria-hidden />
        <span className="truncate text-sm font-medium">{current.title}</span>
      </div>
      <SidebarTrigger className="-mr-1" />
    </header>
  )
}

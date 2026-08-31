"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { settingsNav } from "@/components/layout/nav-items"
import { useOrganizationFeatureSettings } from "@/hooks/use-organization-settings"
import { cn } from "@/lib/utils"

function isSettingsPathActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function SettingsSectionNav() {
  const pathname = usePathname()
  const { data: features } = useOrganizationFeatureSettings()

  const items = settingsNav.filter(
    (item) =>
      item.feature !== "anamnesis" || (features?.anamnesisEnabled ?? false)
  )

  return (
    <nav
      aria-label="Seções de configurações"
      className={cn(
        "sticky top-14 z-10 -mx-4 -mt-4 border-b bg-background/80 px-4 backdrop-blur-md",
        "md:top-20 md:mx-0 md:mt-0 md:w-48 md:shrink-0 md:self-start md:border-b-0 md:bg-transparent md:px-0 md:backdrop-blur-none"
      )}
    >
      <div
        className={cn(
          "flex [scrollbar-width:none] gap-6 overflow-x-auto [&::-webkit-scrollbar]:hidden",
          "md:flex-col md:gap-0.5 md:overflow-visible"
        )}
      >
        {items.map((item) => {
          const isActive = isSettingsPathActive(pathname, item.href)

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "shrink-0 text-sm whitespace-nowrap duration-150 ease-out-strong motion-reduce:transition-none",
                "transition-[color,background-color] focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                "-mb-px inline-flex h-10 items-center border-b-2",
                "md:mb-0 md:h-9 md:w-full md:justify-start md:rounded-md md:border-0 md:px-2.5",
                isActive
                  ? "border-foreground font-medium text-foreground md:bg-muted"
                  : "border-transparent text-muted-foreground hover:text-foreground md:hover:bg-muted/60"
              )}
            >
              {item.title}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

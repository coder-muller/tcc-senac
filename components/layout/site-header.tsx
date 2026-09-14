"use client"

import { Fragment } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { useBreadcrumbOverrideLabel } from "@/components/layout/breadcrumb-override"
import { resolveBreadcrumbs } from "@/components/layout/nav-items"
import { OrgSwitcher } from "@/components/layout/org-switcher"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import type { OrganizationSummary } from "@/server/organizations/organization-schema"

type SiteHeaderProps = {
  organizations: OrganizationSummary[]
  activeOrganizationId: string
}

export function SiteHeader({
  organizations,
  activeOrganizationId,
}: SiteHeaderProps) {
  const pathname = usePathname()
  const overrideLabel = useBreadcrumbOverrideLabel()
  const customerDetailMatch = /^\/customers\/[^/]+$/.exec(pathname)
  const crumbs = customerDetailMatch
    ? [
        { title: "Clientes", href: "/customers" },
        { title: overrideLabel ?? "Cliente", href: pathname },
      ]
    : resolveBreadcrumbs(pathname)

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-sidebar px-3">
      {/* The phone has no room for a trail, so the top strip does the one thing
          the sidebar cannot do while closed: say which organization you are in,
          and let you leave it. The dock owns opening the menu. */}
      <div className="flex w-full items-center justify-center md:hidden">
        <OrgSwitcher
          variant="compact"
          organizations={organizations}
          activeOrganizationId={activeOrganizationId}
        />
      </div>

      <div className="hidden w-full min-w-0 items-center gap-2 md:flex">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mr-1 data-vertical:h-4 data-vertical:self-center"
        />
        <Breadcrumb aria-label="Navegação" className="min-w-0">
          <BreadcrumbList className="flex-nowrap sm:gap-1.5">
            {crumbs.map((crumb, index) => {
              const isLast = index === crumbs.length - 1

              return (
                <Fragment key={crumb.href}>
                  {index > 0 ? <BreadcrumbSeparator /> : null}
                  <BreadcrumbItem className={isLast ? "min-w-0" : "shrink-0"}>
                    {isLast ? (
                      <BreadcrumbPage className="truncate font-medium">
                        {crumb.title}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink render={<Link href={crumb.href} />}>
                        {crumb.title}
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </Fragment>
              )
            })}
          </BreadcrumbList>
        </Breadcrumb>
      </div>
    </header>
  )
}

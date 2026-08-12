"use client"

import { Fragment } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { resolveBreadcrumbs } from "@/components/layout/nav-items"
import { OrgAvatar } from "@/components/layout/org-avatar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { SidebarTrigger } from "@/components/ui/sidebar"
import type { OrganizationSummary } from "@/server/organizations/organization-schema"

type SiteHeaderProps = {
  organization: OrganizationSummary
}

export function SiteHeader({ organization }: SiteHeaderProps) {
  const pathname = usePathname()
  const crumbs = resolveBreadcrumbs(pathname)

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-background/80 px-4 backdrop-blur-md md:hidden">
      <Breadcrumb aria-label="Navegação" className="min-w-0">
        <BreadcrumbList className="flex-nowrap">
          <BreadcrumbItem className="shrink-0">
            <OrgAvatar org={organization} />
            <span className="sr-only">{organization.name}</span>
          </BreadcrumbItem>
          {crumbs.map((crumb, index) => {
            const isLast = index === crumbs.length - 1

            return (
              <Fragment key={crumb.href}>
                <BreadcrumbSeparator />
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
      <SidebarTrigger className="-mr-1 shrink-0" />
    </header>
  )
}

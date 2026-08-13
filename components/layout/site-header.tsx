"use client"

import { Fragment } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { BellIcon } from "lucide-react"

import { useBreadcrumbOverrideLabel } from "@/components/layout/breadcrumb-override"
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
import { Button } from "@/components/ui/button"
import { SidebarTrigger } from "@/components/ui/sidebar"
import type { OrganizationSummary } from "@/server/organizations/organization-schema"

type SiteHeaderProps = {
  organization: OrganizationSummary
}

export function SiteHeader({ organization }: SiteHeaderProps) {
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
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-background/80 px-4 backdrop-blur-md md:rounded-t-xl md:px-6">
      <Breadcrumb aria-label="Navegação" className="min-w-0">
        <BreadcrumbList className="flex-nowrap">
          <BreadcrumbItem className="shrink-0">
            <Link
              href="/dashboard"
              aria-label={organization.name}
              className="md:hidden"
            >
              <OrgAvatar org={organization} />
            </Link>
            <Link
              href="/dashboard"
              className="hidden max-w-[12rem] truncate font-heading text-sm font-semibold tracking-tight text-foreground transition-colors hover:text-foreground/80 md:block"
            >
              {organization.name}
            </Link>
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
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled
          aria-label="Notificações"
        >
          <BellIcon data-icon />
        </Button>
        <SidebarTrigger className="-mr-1 md:hidden" />
      </div>
    </header>
  )
}

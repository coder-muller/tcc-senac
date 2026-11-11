"use client"

import { Fragment } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { useBreadcrumbOverrideLabel } from "@/components/layout/breadcrumb-override"
import { resolveBreadcrumbs } from "@/components/layout/nav-items"
import { OrgSwitcher } from "@/components/layout/org-switcher"
import {
  customerSectionHref,
  customerSectionLabels,
  isCustomerSection,
} from "@/lib/customers/sections"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { LogoIcon } from "@/components/ui/logo-icon"
import { siteName } from "@/lib/site"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import type { OrganizationSummary } from "@/server/organizations/organization-schema"

const customerDetailPattern =
  /^\/customers\/([^/]+)(?:\/(agenda|payments|history|documents|anamnesis)(?:\/print)?)?$/

// A customer's pages hang off a name only the page knows, so the trail is
// assembled here: Clientes › Nome › Seção.
function resolveCustomerBreadcrumbs(
  pathname: string,
  customerName: string | null
) {
  const match = customerDetailPattern.exec(pathname)

  if (!match) return null

  const [, customerId, section] = match
  const crumbs = [
    { title: "Clientes", href: "/customers" },
    // The bare route redirects to the default section, and it keeps the
    // crumb's key distinct from that section's own crumb.
    { title: customerName ?? "Cliente", href: `/customers/${customerId}` },
  ]

  if (section && isCustomerSection(section)) {
    crumbs.push({
      title: customerSectionLabels[section],
      href: customerSectionHref(customerId!, section),
    })
  }

  return crumbs
}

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
  const crumbs =
    resolveCustomerBreadcrumbs(pathname, overrideLabel) ??
    resolveBreadcrumbs(pathname)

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

        {/* A quiet signature on the far edge: muted and at the trail's size,
            so it never competes with the page name. */}
        <div className="ml-auto hidden shrink-0 items-center gap-2 pl-3 text-sm font-medium text-muted-foreground lg:flex">
          <span>{siteName}</span>
          <LogoIcon className="size-4" />
        </div>
      </div>
    </header>
  )
}

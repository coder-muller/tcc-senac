"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  adminNav,
  adminNavItem,
  isPathActive,
  platformNav,
  settingsNav,
  settingsNavItem,
  type NavItem,
  type SettingsNavItem,
} from "@/components/layout/nav-items"
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useOrganizationFeatureSettings } from "@/hooks/use-organization-settings"
import { cn } from "@/lib/utils"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons"

/** The row runs taller than the shadcn default so the sidebar reads as chrome
 *  rather than as a list; the icon grows with it to keep the optical balance. */
export const NAV_ROW = "h-9 gap-2.5 px-2.5"
export const NAV_ICON = "size-4.5"

type Panel = "main" | "settings" | "admin"

export function NavMain({ isPlatformAdmin }: { isPlatformAdmin: boolean }) {
  const pathname = usePathname()
  const { data: features } = useOrganizationFeatureSettings()

  const settingsActive = isPathActive(pathname, settingsNavItem.href)
  const adminActive =
    isPlatformAdmin && isPathActive(pathname, adminNavItem.href)

  const routePanel: Panel = settingsActive
    ? "settings"
    : adminActive
      ? "admin"
      : "main"

  const [panel, setPanel] = React.useState<Panel>(routePanel)
  const [lastRoutePanel, setLastRoutePanel] = React.useState<Panel>(routePanel)

  /** Navigating decides the panel; clicking the row only previews it. Comparing
   *  against the last route-derived value keeps a manual switch from being
   *  undone on the next render. */
  if (routePanel !== lastRoutePanel) {
    setLastRoutePanel(routePanel)
    setPanel(routePanel)
  }

  const settingsSections = settingsNav.filter(
    (item) =>
      item.feature !== "anamnesis" || (features?.anamnesisEnabled ?? false)
  )

  // Sliding a panel out makes it inert under whatever was focused there, and
  // the browser drops that focus on the body. Carry it into the panel that
  // slid in, but only when it really came from the one leaving.
  const groupRef = React.useRef<HTMLDivElement>(null)

  React.useLayoutEffect(() => {
    const group = groupRef.current
    const focused = document.activeElement

    if (
      !group ||
      !(focused instanceof HTMLElement) ||
      !group.contains(focused) ||
      !focused.closest("[inert]")
    ) {
      return
    }

    group
      .querySelector<HTMLElement>(
        ":scope > :not([inert]) :is(a[href], button):not([disabled])"
      )
      ?.focus()
  }, [panel])

  return (
    <SidebarGroup ref={groupRef} className="relative flex-1 overflow-hidden">
      <Panel active={panel === "main"} from="start" fill>
        <SidebarMenu>
          {platformNav.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                className={NAV_ROW}
                isActive={isPathActive(pathname, item.href)}
                render={
                  <Link href={item.href}>
                    <HugeiconsIcon
                      icon={item.icon}
                      strokeWidth={2}
                      className={NAV_ICON}
                    />
                    <span>{item.title}</span>
                  </Link>
                }
              />
            </SidebarMenuItem>
          ))}

          <SectionRow
            item={settingsNavItem}
            isActive={settingsActive}
            firstHref={settingsSections[0]?.href ?? settingsNavItem.href}
            onOpen={() => setPanel("settings")}
          />
        </SidebarMenu>

        {/* Platform admin is a different job from running an organization, so
            it sits away from the work menu, against the footer. */}
        {isPlatformAdmin ? (
          <SidebarMenu className="-mx-2 mt-auto w-auto border-t px-2 pt-2">
            <SectionRow
              item={adminNavItem}
              isActive={adminActive}
              firstHref={adminNav[0].href}
              onOpen={() => setPanel("admin")}
            />
          </SidebarMenu>
        ) : null}
      </Panel>

      <Panel active={panel === "settings"} from="end">
        <SectionPanel
          title={settingsNavItem.title}
          items={settingsSections}
          pathname={pathname}
          onBack={() => setPanel("main")}
        />
      </Panel>

      {isPlatformAdmin ? (
        <Panel active={panel === "admin"} from="end">
          <SectionPanel
            title={adminNavItem.title}
            items={adminNav}
            pathname={pathname}
            onBack={() => setPanel("main")}
          />
        </Panel>
      ) : null}
    </SidebarGroup>
  )
}

/** On the section you are already in, the row is a button that reopens the
 *  panel; from anywhere else it is a link that also lands you in it. */
function SectionRow({
  item,
  isActive,
  firstHref,
  onOpen,
}: {
  item: NavItem
  isActive: boolean
  firstHref: string
  onOpen: () => void
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        className={NAV_ROW}
        isActive={isActive}
        onClick={onOpen}
        render={isActive ? <button type="button" /> : <Link href={firstHref} />}
      >
        <HugeiconsIcon icon={item.icon} strokeWidth={2} className={NAV_ICON} />
        <span>{item.title}</span>
        <HugeiconsIcon
          icon={ArrowRight01Icon}
          strokeWidth={2}
          className="ml-auto size-3.5 text-sidebar-foreground/50 transition-[translate] duration-150 ease-out-strong group-hover/menu-button:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover/menu-button:translate-x-0"
        />
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function SectionPanel({
  title,
  items,
  pathname,
  onBack,
}: {
  title: string
  items: SettingsNavItem[]
  pathname: string
  onBack: () => void
}) {
  return (
    <>
      <button
        type="button"
        aria-label="Voltar para o menu principal"
        onClick={onBack}
        className="group/back relative mb-1 flex h-9 w-full items-center rounded-md px-2.5 text-sidebar-foreground/70 transition-colors duration-150 outline-none hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring"
      >
        <HugeiconsIcon
          icon={ArrowLeft01Icon}
          strokeWidth={2}
          className="size-4 shrink-0 transition-[translate] duration-150 ease-out-strong group-hover/back:-translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover/back:translate-x-0"
        />
        <span className="pointer-events-none absolute inset-x-0 text-center text-sm font-medium text-sidebar-foreground">
          {title}
        </span>
      </button>

      <SidebarMenu>
        {items.map((item) => (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              className={cn(NAV_ROW, "pl-8")}
              isActive={isPathActive(pathname, item.href)}
              render={
                <Link href={item.href}>
                  <span>{item.title}</span>
                </Link>
              }
            />
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </>
  )
}

/** Both panels stay mounted so the slide has something to slide; the inactive
 *  one is taken out of the tab order and out of the accessibility tree. */
function Panel({
  active,
  from,
  fill = false,
  children,
}: {
  active: boolean
  from: "start" | "end"
  fill?: boolean
  children: React.ReactNode
}) {
  return (
    <div
      inert={!active}
      aria-hidden={!active}
      className={cn(
        "transition-[opacity,translate] duration-200 ease-out-strong motion-reduce:transition-opacity motion-reduce:duration-150",
        active
          ? cn(
              "relative translate-x-0 opacity-100",
              fill && "flex flex-1 flex-col"
            )
          : cn(
              "pointer-events-none absolute inset-x-2 top-2 opacity-0 motion-reduce:translate-x-0",
              from === "start" ? "-translate-x-3" : "translate-x-3"
            )
      )}
    >
      {children}
    </div>
  )
}

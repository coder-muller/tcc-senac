"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  adminGroups,
  adminNav,
  adminNavItem,
  isPathActive,
  platformGroups,
  settingsGroups,
  settingsNavItem,
  type NavItem,
  type SettingsNavGroup,
} from "@/components/layout/nav-items"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useOrganizationFeatureSettings } from "@/hooks/use-organization-settings"
import { cn } from "@/lib/utils"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons"

/** The row runs taller than the shadcn default so the sidebar reads as chrome
 *  rather than as a list; the icon grows with it to keep the optical balance.
 *  It is the same 40px tall open or folded, and its padding centres the icon
 *  on the rail, so folding moves nothing but the width. Everything after the
 *  icon fades on the rail; it stays in the tree for its name. */
export const NAV_ROW =
  "h-10 gap-2.5 px-[11px] [&>*:not(:first-child)]:rail-fade"
export const NAV_ICON = "size-4.5"

type Panel = "main" | "settings" | "admin"

export function NavMain({ isPlatformAdmin }: { isPlatformAdmin: boolean }) {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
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

  // Groups left empty by the feature gate are dropped with their title.
  const settingsVisible = settingsGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.feature !== "anamnesis" || (features?.anamnesisEnabled ?? false)
      ),
    }))
    .filter((group) => group.items.length > 0)

  // Sliding a panel out makes it inert under whatever was focused there, and
  // the browser drops that focus on the body. Carry it into the panel that
  // slid in, but only when it really came from the one leaving.
  const groupRef = React.useRef<HTMLDivElement>(null)

  React.useLayoutEffect(() => {
    const group = groupRef.current
    const focused = document.activeElement

    // A panel opens from its top, not from where the last one was scrolled.
    group?.closest('[data-sidebar="content"]')?.scrollTo({ top: 0 })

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
    // Clip, not hidden: a scroll container would shrink to the space left and
    // cut the rows off; clipped, it grows with them and the content scrolls.
    <SidebarGroup ref={groupRef} className="relative flex-1 overflow-clip">
      <Panel active={panel === "main"} from="start" fill>
        <div className="flex flex-col gap-4">
          {platformGroups.map((group, index) => (
            <NavGroupList key={group.label ?? index} label={group.label}>
              {group.items.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    className={NAV_ROW}
                    tooltip={item.title}
                    isActive={isPathActive(pathname, item.href)}
                    render={
                      <Link
                        href={item.href}
                        onClick={() => setOpenMobile(false)}
                      >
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
            </NavGroupList>
          ))}
        </div>

        {/* Setting up the company is not the day's work, and platform admin
            is not even the company's: both sit against the footer. */}
        <SidebarMenu className="mt-auto pt-4">
          <SectionRow
            item={settingsNavItem}
            isActive={settingsActive}
            firstHref={
              settingsVisible[0]?.items[0]?.href ?? settingsNavItem.href
            }
            onOpen={() => setPanel("settings")}
          />
          {isPlatformAdmin ? (
            <SectionRow
              item={adminNavItem}
              isActive={adminActive}
              firstHref={adminNav[0].href}
              onOpen={() => setPanel("admin")}
            />
          ) : null}
        </SidebarMenu>
      </Panel>

      <Panel active={panel === "settings"} from="end">
        <SectionPanel
          title={settingsNavItem.title}
          groups={settingsVisible}
          pathname={pathname}
          onBack={() => setPanel("main")}
        />
      </Panel>

      {isPlatformAdmin ? (
        <Panel active={panel === "admin"} from="end">
          <SectionPanel
            title={adminNavItem.title}
            groups={adminGroups}
            pathname={pathname}
            onBack={() => setPanel("main")}
          />
        </Panel>
      ) : null}
    </SidebarGroup>
  )
}

/** A run of rows under an optional label, announced as one list. */
function NavGroupList({
  label,
  children,
}: {
  label?: string
  children: React.ReactNode
}) {
  const labelId = React.useId()

  return (
    <div className="flex flex-col">
      {label ? (
        <SidebarGroupLabel id={labelId} className="h-7 px-[11px]">
          <span className="rail-fade">{label}</span>
          {/* On the rail the name gives way to a short stroke, so the icons
              still read as groups. */}
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 h-px w-4 bg-sidebar-foreground/20 opacity-0 transition-opacity duration-90 ease-out-strong group-data-[collapsible=icon]:opacity-100 group-data-[collapsible=icon]:delay-90 group-data-[collapsible=icon]:duration-150"
          />
        </SidebarGroupLabel>
      ) : null}
      <SidebarMenu aria-labelledby={label ? labelId : undefined}>
        {children}
      </SidebarMenu>
    </div>
  )
}

/** On the section you are already in, the row is a button that reopens the
 *  panel; from anywhere else it is a link that also lands you in it. On a
 *  phone it only opens the panel: the link would change the page under the
 *  sheet, and the sheet closes on navigation before a panel item can be picked. */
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
  const { isMobile } = useSidebar()

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        className={NAV_ROW}
        tooltip={item.title}
        isActive={isActive}
        onClick={onOpen}
        render={
          isActive || isMobile ? (
            <button type="button" />
          ) : (
            <Link href={firstHref} />
          )
        }
      >
        <HugeiconsIcon icon={item.icon} strokeWidth={2} className={NAV_ICON} />
        <span className="overflow-hidden">{item.title}</span>
        {/* Wrapped, so the rail fade and the hover nudge keep their own
            timing. */}
        <span className="ml-auto flex">
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            strokeWidth={2}
            className="size-3.5 text-sidebar-foreground/50 transition-[translate] duration-150 ease-out-strong group-hover/menu-button:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover/menu-button:translate-x-0"
          />
        </span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

/** The panel's title is also the way back, the way a phone's settings name
 *  the screen you are leaving next to the arrow. */
function SectionPanel({
  title,
  groups,
  pathname,
  onBack,
}: {
  title: string
  groups: SettingsNavGroup[]
  pathname: string
  onBack: () => void
}) {
  const { setOpenMobile } = useSidebar()

  return (
    <div className="flex flex-col gap-4">
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            className={cn(NAV_ROW, "font-medium")}
            tooltip="Voltar ao menu principal"
            onClick={onBack}
          >
            <HugeiconsIcon
              icon={ArrowLeft01Icon}
              strokeWidth={2}
              className={cn(
                NAV_ICON,
                "text-sidebar-foreground/70 transition-[translate] duration-150 ease-out-strong group-hover/menu-button:-translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover/menu-button:translate-x-0"
              )}
            />
            <span>
              {title}
              <span className="sr-only">, voltar ao menu principal</span>
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>

      {groups.map((group, index) => (
        <NavGroupList key={group.label ?? index} label={group.label}>
          {group.items.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                className={NAV_ROW}
                tooltip={item.title}
                isActive={isPathActive(pathname, item.href)}
                render={
                  <Link href={item.href} onClick={() => setOpenMobile(false)}>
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
        </NavGroupList>
      ))}
    </div>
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

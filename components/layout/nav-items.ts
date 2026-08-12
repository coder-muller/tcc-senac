import {
  Building2Icon,
  CalendarDaysIcon,
  LayoutDashboardIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

export type NavSubItem = {
  title: string
  href: string
  icon: LucideIcon
}

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
  subItems?: NavSubItem[]
}

export const platformNav: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboardIcon },
  { title: "Clientes", href: "/customers", icon: UsersIcon },
  { title: "Calendário", href: "/calendar", icon: CalendarDaysIcon },
  {
    title: "Configurações",
    href: "/settings",
    icon: SettingsIcon,
    subItems: [
      { title: "Conta", href: "/settings/account", icon: UserIcon },
      {
        title: "Organização",
        href: "/settings/organization",
        icon: Building2Icon,
      },
      { title: "Membros", href: "/settings/members", icon: UsersIcon },
    ],
  },
]

export type BreadcrumbSegment = {
  title: string
  href: string
}

export function resolveNavItem(pathname: string): NavItem | NavSubItem {
  for (const item of platformNav) {
    const activeSubItem = item.subItems?.find(
      (subItem) =>
        pathname === subItem.href || pathname.startsWith(`${subItem.href}/`)
    )

    if (activeSubItem) {
      return activeSubItem
    }
  }

  return (
    platformNav.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? platformNav[0]
  )
}

export function resolveBreadcrumbs(pathname: string): BreadcrumbSegment[] {
  for (const item of platformNav) {
    const activeSubItem = item.subItems?.find(
      (subItem) =>
        pathname === subItem.href || pathname.startsWith(`${subItem.href}/`)
    )

    if (activeSubItem) {
      return [
        { title: item.title, href: item.href },
        { title: activeSubItem.title, href: activeSubItem.href },
      ]
    }
  }

  const current =
    platformNav.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? platformNav[0]

  return [{ title: current.title, href: current.href }]
}

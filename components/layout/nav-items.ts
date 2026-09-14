import {
  CalendarDaysIcon,
  LayoutDashboardIcon,
  SettingsIcon,
  ShieldIcon,
  UsersIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react"

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
}

export const platformNav: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboardIcon },
  { title: "Calendário", href: "/calendar", icon: CalendarDaysIcon },
  { title: "Clientes", href: "/customers", icon: UsersIcon },
  { title: "Finanças", href: "/finances", icon: WalletIcon },
]

/** Settings and admin own a panel rather than a row, so they sit apart. */
export const settingsNavItem: NavItem = {
  title: "Configurações",
  href: "/settings",
  icon: SettingsIcon,
}

export const adminNavItem: NavItem = {
  title: "Admin",
  href: "/admin",
  icon: ShieldIcon,
}

export type SettingsNavItem = {
  title: string
  href: string
  /** Optional org feature gate; the section is hidden while it is disabled. */
  feature?: "anamnesis"
}

export const settingsNav: SettingsNavItem[] = [
  { title: "Conta", href: "/settings/account" },
  { title: "Organização", href: "/settings/organization" },
  { title: "Membros", href: "/settings/members" },
  { title: "Categorias", href: "/settings/categories" },
  { title: "Anamnese", href: "/settings/anamnesis", feature: "anamnesis" },
  { title: "Armazenamento", href: "/settings/storage" },
  { title: "Auditoria", href: "/settings/audit" },
]

export const adminNav: SettingsNavItem[] = [
  { title: "Usuários", href: "/admin/users" },
  { title: "Organizações", href: "/admin/organizations" },
]

export type BreadcrumbSegment = {
  title: string
  href: string
}

export function isPathActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function resolveBreadcrumbs(pathname: string): BreadcrumbSegment[] {
  const settingsSection = settingsNav.find((item) =>
    isPathActive(pathname, item.href)
  )

  if (settingsSection) {
    return [
      { title: settingsNavItem.title, href: settingsNavItem.href },
      { title: settingsSection.title, href: settingsSection.href },
    ]
  }

  if (isPathActive(pathname, settingsNavItem.href)) {
    return [{ title: settingsNavItem.title, href: settingsNavItem.href }]
  }

  const adminSection = adminNav.find((item) =>
    isPathActive(pathname, item.href)
  )

  if (adminSection) {
    return [
      { title: adminNavItem.title, href: adminNavItem.href },
      { title: adminSection.title, href: adminSection.href },
    ]
  }

  if (isPathActive(pathname, adminNavItem.href)) {
    return [{ title: adminNavItem.title, href: adminNavItem.href }]
  }

  if (isPathActive(pathname, "/reports")) {
    return [
      { title: "Finanças", href: "/finances" },
      { title: "Relatórios", href: "/reports" },
    ]
  }

  const current =
    platformNav.find((item) => isPathActive(pathname, item.href)) ??
    platformNav[0]

  return [{ title: current.title, href: current.href }]
}

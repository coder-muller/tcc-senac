import {
  CalendarDaysIcon,
  LayoutDashboardIcon,
  SettingsIcon,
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
  { title: "Configurações", href: "/settings", icon: SettingsIcon },
]

export type SettingsNavItem = {
  title: string
  href: string
  /** Optional org feature gate; the section is hidden while it is disabled. */
  feature?: "anamnesis"
}

export const settingsNav: SettingsNavItem[] = [
  { title: "Conta", href: "/settings/account" },
  { title: "Organização", href: "/settings/organization" },
  { title: "Categorias", href: "/settings/categories" },
  { title: "Anamnese", href: "/settings/anamnesis", feature: "anamnesis" },
  { title: "Armazenamento", href: "/settings/storage" },
  { title: "Membros", href: "/settings/members" },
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

function isPathActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function resolveBreadcrumbs(pathname: string): BreadcrumbSegment[] {
  const settingsSection = settingsNav.find((item) =>
    isPathActive(pathname, item.href)
  )

  if (settingsSection) {
    return [
      { title: "Configurações", href: "/settings" },
      { title: settingsSection.title, href: settingsSection.href },
    ]
  }

  if (isPathActive(pathname, "/settings")) {
    return [{ title: "Configurações", href: "/settings" }]
  }

  const adminSection = adminNav.find((item) =>
    isPathActive(pathname, item.href)
  )

  if (adminSection) {
    return [
      { title: "Admin", href: "/admin" },
      { title: adminSection.title, href: adminSection.href },
    ]
  }

  if (isPathActive(pathname, "/admin")) {
    return [{ title: "Admin", href: "/admin" }]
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

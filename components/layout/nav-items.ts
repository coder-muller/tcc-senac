import { type IconSvgElement } from "@hugeicons/react"
import {
  Calendar03Icon,
  ChartIcon,
  DashboardSquare01Icon,
  SettingsIcon,
  Shield01Icon,
  UserCircleIcon,
  UserGroupIcon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons"

export type NavItem = {
  title: string
  href: string
  icon: IconSvgElement
}

export const platformNav: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: DashboardSquare01Icon },
  { title: "Calendário", href: "/calendar", icon: Calendar03Icon },
  { title: "Clientes", href: "/customers", icon: UserGroupIcon },
  { title: "Finanças", href: "/finances", icon: Wallet01Icon },
  { title: "Relatórios", href: "/reports", icon: ChartIcon },
]

/** Settings and admin own a panel rather than a row, so they sit apart. */
export const settingsNavItem: NavItem = {
  title: "Configurações",
  href: "/settings",
  icon: SettingsIcon,
}

/** Reached only from the user menu: it belongs to the person, not the company. */
export const accountNavItem: NavItem = {
  title: "Conta",
  href: "/account",
  icon: UserCircleIcon,
}

export const adminNavItem: NavItem = {
  title: "Admin",
  href: "/admin",
  icon: Shield01Icon,
}

export type SettingsNavItem = {
  title: string
  href: string
  /** Optional org feature gate; the section is hidden while it is disabled. */
  feature?: "anamnesis"
}

export const settingsNav: SettingsNavItem[] = [
  { title: "Empresa", href: "/settings/organization" },
  { title: "Membros", href: "/settings/members" },
  { title: "Categorias", href: "/settings/categories" },
  { title: "Anamnese", href: "/settings/anamnesis", feature: "anamnesis" },
  { title: "Armazenamento", href: "/settings/storage" },
  { title: "Auditoria", href: "/settings/audit" },
]

export const adminNav: SettingsNavItem[] = [
  { title: "Usuários", href: "/admin/users" },
  { title: "Empresas", href: "/admin/organizations" },
]

export type BreadcrumbSegment = {
  title: string
  href: string
}

export function isPathActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function resolveBreadcrumbs(pathname: string): BreadcrumbSegment[] {
  if (isPathActive(pathname, accountNavItem.href)) {
    return [{ title: accountNavItem.title, href: accountNavItem.href }]
  }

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

  const current =
    platformNav.find((item) => isPathActive(pathname, item.href)) ??
    platformNav[0]

  return [{ title: current.title, href: current.href }]
}

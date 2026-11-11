import { type IconSvgElement } from "@hugeicons/react"
import {
  Building03Icon,
  Calendar03Icon,
  ChartIcon,
  DashboardSquare01Icon,
  HardDriveIcon,
  SettingsIcon,
  Shield01Icon,
  StethoscopeIcon,
  Tag01Icon,
  UserAccountIcon,
  UserCircleIcon,
  UserGroupIcon,
  UserMultiple02Icon,
  Wallet01Icon,
  WorkHistoryIcon,
} from "@hugeicons/core-free-icons"

export type NavItem = {
  title: string
  href: string
  icon: IconSvgElement
}

/** A run of rows under an optional title. */
export type NavGroup<Item = NavItem> = {
  /** Unlabelled groups lead the menu: what the app is opened for. */
  label?: string
  items: Item[]
}

export const platformGroups: NavGroup[] = [
  {
    items: [
      { title: "Dashboard", href: "/dashboard", icon: DashboardSquare01Icon },
      { title: "Calendário", href: "/calendar", icon: Calendar03Icon },
    ],
  },
  {
    label: "Gestão",
    items: [
      { title: "Clientes", href: "/customers", icon: UserGroupIcon },
      { title: "Finanças", href: "/finances", icon: Wallet01Icon },
      { title: "Relatórios", href: "/reports", icon: ChartIcon },
    ],
  },
]

export const platformNav: NavItem[] = platformGroups.flatMap(
  (group) => group.items
)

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
  icon: IconSvgElement
  /** Optional org feature gate; the section is hidden while it is disabled. */
  feature?: "anamnesis"
}

export type SettingsNavGroup = NavGroup<SettingsNavItem>

export const settingsGroups: SettingsNavGroup[] = [
  {
    label: "Empresa",
    items: [
      {
        title: "Empresa",
        href: "/settings/organization",
        icon: Building03Icon,
      },
      { title: "Membros", href: "/settings/members", icon: UserMultiple02Icon },
      { title: "Auditoria", href: "/settings/audit", icon: WorkHistoryIcon },
    ],
  },
  {
    label: "Atendimento",
    items: [
      { title: "Categorias", href: "/settings/categories", icon: Tag01Icon },
      {
        title: "Anamnese",
        href: "/settings/anamnesis",
        icon: StethoscopeIcon,
        feature: "anamnesis",
      },
      {
        title: "Armazenamento",
        href: "/settings/storage",
        icon: HardDriveIcon,
      },
    ],
  },
]

export const settingsNav: SettingsNavItem[] = settingsGroups.flatMap(
  (group) => group.items
)

export const adminGroups: SettingsNavGroup[] = [
  {
    items: [
      { title: "Usuários", href: "/admin/users", icon: UserAccountIcon },
      {
        title: "Empresas",
        href: "/admin/organizations",
        icon: Building03Icon,
      },
    ],
  },
]

export const adminNav: SettingsNavItem[] = adminGroups.flatMap(
  (group) => group.items
)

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

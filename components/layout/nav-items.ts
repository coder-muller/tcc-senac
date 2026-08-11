import {
  CalendarDaysIcon,
  LayoutDashboardIcon,
  SettingsIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

export const platformNav: {
  title: string
  href: string
  icon: LucideIcon
}[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboardIcon },
  { title: "Clientes", href: "/clients", icon: UsersIcon },
  { title: "Eventos", href: "/events", icon: CalendarDaysIcon },
  { title: "Configurações", href: "/settings", icon: SettingsIcon },
]

export function resolveNavItem(pathname: string) {
  return (
    platformNav.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? platformNav[0]
  )
}

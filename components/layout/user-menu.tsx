"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  ChevronsUpDownIcon,
  LogOutIcon,
  MonitorIcon,
  MoonIcon,
  ShieldIcon,
  SunIcon,
  UserIcon,
} from "lucide-react"
import { useTheme } from "next-themes"

import {
  sidebarCollapseIcon,
  sidebarCollapseLabel,
} from "@/components/layout/sidebar-motion"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { authClient } from "@/lib/auth/client"
import { isPlatformAdmin } from "@/lib/auth/role-can"
import { cn } from "@/lib/utils"

export type UserMenuUser = {
  name: string
  email: string
  image?: string | null
  role?: string | null
}

type UserMenuProps = {
  user: UserMenuUser
}

export function UserMenu({ user }: UserMenuProps) {
  const router = useRouter()
  const { isMobile } = useSidebar()
  const { theme, setTheme } = useTheme()
  const [isSigningOut, setIsSigningOut] = React.useState(false)

  const name = user.name.trim()
  const nameParts = name.split(/\s+/).filter(Boolean)
  const emailLocal = user.email.split("@")[0]?.trim() ?? ""
  const initials =
    nameParts.length >= 2
      ? (nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase()
      : nameParts.length === 1
        ? nameParts[0].slice(0, 2).toUpperCase()
        : emailLocal
          ? emailLocal.slice(0, 2).toUpperCase()
          : "?"

  async function handleSignOut() {
    if (isSigningOut) return

    setIsSigningOut(true)
    try {
      await authClient.signOut()
      router.push("/sign-in")
      router.refresh()
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                tooltip={user.name}
                className="group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:gap-0 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                aria-label="Menu do usuário"
              />
            }
          >
            <Avatar className="duration-sidebar size-8 rounded-lg transition-[width,height] ease-out-strong group-data-[collapsible=icon]:rounded-full motion-reduce:transition-none">
              {user.image ? (
                <AvatarImage src={user.image} alt={name || user.email} />
              ) : null}
              <AvatarFallback className="rounded-lg bg-foreground text-xs font-medium text-background group-data-[collapsible=icon]:rounded-full">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div
              className={cn(
                "grid min-w-0 flex-1 text-left text-sm leading-tight",
                sidebarCollapseLabel
              )}
            >
              <span className="truncate font-medium">{user.name}</span>
              <span className="truncate text-xs text-muted-foreground">
                {user.email}
              </span>
            </div>
            <ChevronsUpDownIcon
              className={cn("ml-auto", sidebarCollapseIcon)}
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-60"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-normal">
                <span className="block truncate text-sm font-medium text-foreground">
                  {user.name}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {user.email}
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                onClick={() => router.push("/settings/account")}
              >
                <UserIcon /> Conta
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
              <DropdownMenuLabel>Tema</DropdownMenuLabel>
              <DropdownMenuRadioItem value="light">
                <SunIcon /> Claro
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark">
                <MoonIcon /> Escuro
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system">
                <MonitorIcon /> Sistema
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            {isPlatformAdmin(user) ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/admin/users")}>
                  <ShieldIcon /> Admin
                </DropdownMenuItem>
              </>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={handleSignOut}
              disabled={isSigningOut}
            >
              <LogOutIcon /> {isSigningOut ? "Saindo..." : "Sair"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

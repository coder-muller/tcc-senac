"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { ThemeSwitcher } from "@/components/layout/theme-switcher"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"
import { authClient } from "@/lib/auth/client"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Logout01Icon,
  SettingsIcon,
  MoreHorizontalIcon,
} from "@hugeicons/core-free-icons"

export type UserMenuUser = {
  name: string
  email: string
  image?: string | null
  role?: string | null
}

function initials(name: string, email: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)

  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }

  const local = email.split("@")[0]?.trim() ?? ""

  return local ? local.slice(0, 2).toUpperCase() : "?"
}

export function UserMenu({ user }: { user: UserMenuUser }) {
  const router = useRouter()
  const [isSigningOut, setIsSigningOut] = React.useState(false)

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
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 py-1.5 text-left transition-colors duration-150 outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring data-open:bg-sidebar-accent"
        aria-label="Menu do usuário"
      >
        <Avatar className="size-6">
          {user.image ? <AvatarImage src={user.image} alt="" /> : null}
          <AvatarFallback className="bg-foreground text-[0.625rem] font-medium text-background">
            {initials(user.name, user.email)}
          </AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1 truncate text-sm">{user.name}</span>
        <HugeiconsIcon
          icon={MoreHorizontalIcon}
          strokeWidth={2}
          className="size-4 shrink-0 text-muted-foreground"
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-(--anchor-width) min-w-64 p-0"
      >
        <div className="flex items-center gap-2 p-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
          </div>
          <Link
            href="/account"
            aria-label="Conta"
            className="rounded-md p-1 text-muted-foreground transition-colors duration-150 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <HugeiconsIcon
              icon={SettingsIcon}
              strokeWidth={2}
              className="size-4"
            />
          </Link>
        </div>

        <DropdownMenuSeparator className="my-0" />

        <div className="p-1">
          {/* The switcher stays put while you try the three themes, so the menu
              must survive a click on it. */}
          <div className="flex h-9 items-center justify-between gap-2 rounded-md px-2">
            <span className="text-sm">Tema</span>
            <ThemeSwitcher />
          </div>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            variant="destructive"
            className="justify-between"
            closeOnClick={false}
            disabled={isSigningOut}
            aria-busy={isSigningOut}
            onClick={handleSignOut}
          >
            <span>{isSigningOut ? "Saindo..." : "Sair"}</span>
            {isSigningOut ? (
              <Spinner className="size-4" aria-hidden />
            ) : (
              <HugeiconsIcon
                icon={Logout01Icon}
                strokeWidth={2}
                className="size-4"
              />
            )}
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

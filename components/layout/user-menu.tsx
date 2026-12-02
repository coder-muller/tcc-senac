"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { InvitationsDialog } from "@/components/layout/invitations-inbox"
import { ThemeSwitcher } from "@/components/layout/theme-switcher"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useSidebar } from "@/components/ui/sidebar"
import { Spinner } from "@/components/ui/spinner"
import { usePendingInvitationInbox } from "@/hooks/use-organizations"
import { authClient } from "@/lib/auth/client"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Logout01Icon,
  Mail01Icon,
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
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [invitationsOpen, setInvitationsOpen] = React.useState(false)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const { invitations } = usePendingInvitationInbox()
  const pendingCount = invitations?.total ?? 0
  const { state, isMobile } = useSidebar()
  // On the rail the trigger is a lone avatar, with no room above it.
  const onRail = state === "collapsed" && !isMobile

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
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger
          ref={triggerRef}
          // One row open or folded: padded so the avatar sits where the rail
          // centres it, narrowing with the sidebar instead of swapping shape.
          className="flex h-10 w-full min-w-0 items-center gap-2 overflow-hidden rounded-md px-2 text-left transition-colors duration-150 outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring data-open:bg-sidebar-accent"
          aria-label={
            pendingCount > 0
              ? "Menu do usuário, você tem convites pendentes"
              : "Menu do usuário"
          }
        >
          <span className="relative shrink-0">
            <Avatar className="size-6">
              {user.image ? <AvatarImage src={user.image} alt="" /> : null}
              <AvatarFallback className="bg-foreground text-[0.625rem] font-medium text-background">
                {initials(user.name, user.email)}
              </AvatarFallback>
            </Avatar>
            {/* Arrives with the query, so it settles in rather than blinking on. */}
            {pendingCount > 0 ? (
              <span
                aria-hidden
                className="absolute -top-0.5 -right-0.5 size-2 animate-badge-in rounded-full bg-primary ring-2 ring-sidebar motion-reduce:animate-quiet-fade"
              />
            ) : null}
          </span>
          <span className="min-w-0 flex-1 rail-fade truncate text-sm">
            {user.name}
          </span>
          <HugeiconsIcon
            icon={MoreHorizontalIcon}
            strokeWidth={2}
            className="size-4 shrink-0 rail-fade text-muted-foreground"
          />
        </DropdownMenuTrigger>

        <DropdownMenuContent
          side={onRail ? "right" : "top"}
          align={onRail ? "end" : "start"}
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
              // A plain link, not a menu item, so it must close the menu itself;
              // left open, the menu keeps the page it opens from scrolling.
              onClick={() => setMenuOpen(false)}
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
            <DropdownMenuGroup>
              <DropdownMenuItem
                className="justify-between"
                onClick={() => setInvitationsOpen(true)}
              >
                <span className="flex items-center gap-2">
                  Convites
                  {pendingCount > 0 ? (
                    <Badge className="h-4.5 min-w-4.5 px-1 tabular-nums">
                      {pendingCount}
                    </Badge>
                  ) : null}
                </span>
                <HugeiconsIcon
                  icon={Mail01Icon}
                  strokeWidth={2}
                  className="size-4 text-muted-foreground"
                />
              </DropdownMenuItem>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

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

      <InvitationsDialog
        finalFocus={triggerRef}
        open={invitationsOpen}
        onOpenChange={setInvitationsOpen}
      />
    </>
  )
}

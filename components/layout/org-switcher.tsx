"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { CreateOrganizationDialog } from "@/components/layout/create-organization-dialog"
import { OrgAvatar } from "@/components/layout/org-avatar"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { SIDEBAR_FOLD_MS, useSidebar } from "@/components/ui/sidebar"
import { Spinner } from "@/components/ui/spinner"
import { useSetActiveOrganization } from "@/hooks/use-organizations"
import { cn } from "@/lib/utils"
import type { OrganizationSummary } from "@/server/organizations/organization-schema"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Tick02Icon,
  UnfoldMoreIcon,
  Add01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons"

/** The command input carries its own field chrome; inside the popover the
 *  border belongs to the row, not to the input. */
const FLAT_INPUT = [
  "[&_[data-slot=command-input-wrapper]]:min-w-0",
  "[&_[data-slot=command-input-wrapper]]:flex-1",
  "[&_[data-slot=command-input-wrapper]]:p-0",
  "[&_[data-slot=input-group]]:h-10!",
  "[&_[data-slot=input-group]]:rounded-none!",
  "[&_[data-slot=input-group]]:border-0",
  "[&_[data-slot=input-group]]:bg-transparent",
  "[&_[data-slot=input-group]]:shadow-none!",
].join(" ")

type OrgSwitcherProps = {
  organizations: OrganizationSummary[]
  activeOrganizationId: string
  variant?: "full" | "compact"
}

function SwitcherIcon({
  pending,
  className,
}: {
  pending: boolean
  className?: string
}) {
  return pending ? (
    <Spinner className={cn(className, "text-muted-foreground")} aria-hidden />
  ) : (
    <HugeiconsIcon
      icon={UnfoldMoreIcon}
      strokeWidth={2}
      className={cn(className, "text-muted-foreground")}
    />
  )
}

export function OrgSwitcher({
  organizations,
  activeOrganizationId,
  variant = "full",
}: OrgSwitcherProps) {
  const compact = variant === "compact"
  const { state, isMobile } = useSidebar()
  const folded = !compact && state === "collapsed" && !isMobile
  // The rail has room for the avatar alone, so the avatar is the switcher. It
  // takes over once the fold has finished, so the name fades out with the
  // menu labels instead of vanishing on the first frame; unfolding gives the
  // name back at once.
  const [onRail, setOnRail] = React.useState(folded)
  // The swap unmounts whatever held focus, so a keyboard fold (Ctrl/Cmd+B)
  // would drop it on the body; the trigger that takes over gets it instead.
  const [carryFocus, setCarryFocus] = React.useState(false)
  const triggerRef = React.useRef<HTMLButtonElement>(null)

  function holdsFocus() {
    return (
      typeof document !== "undefined" &&
      (document.activeElement?.hasAttribute("data-org-switcher") ?? false)
    )
  }

  if (!folded && onRail) {
    setCarryFocus(holdsFocus())
    setOnRail(false)
  }

  React.useLayoutEffect(() => {
    if (carryFocus) triggerRef.current?.focus()
  }, [carryFocus, onRail])

  React.useEffect(() => {
    if (!folded) return

    // Reduced motion snaps the width, so the avatar takes over at once rather
    // than leaving the full row squeezed into the rail for the fold's length.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const timer = window.setTimeout(
      () => {
        setCarryFocus(holdsFocus())
        setOnRail(true)
      },
      reduce ? 0 : SIDEBAR_FOLD_MS
    )
    return () => window.clearTimeout(timer)
  }, [folded])

  // The name comes back the way the menu labels do, but only on the way out of
  // the rail: a sidebar that loads open has nothing to unfold.
  const [lastOnRail, setLastOnRail] = React.useState(onRail)
  const [unfolded, setUnfolded] = React.useState(false)

  if (onRail !== lastOnRail) {
    setLastOnRail(onRail)
    setUnfolded(!onRail)
  }

  const unfoldIn = cn(
    "rail-fade",
    unfolded && "animate-rail-in motion-reduce:animate-step-fade"
  )
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [createOpen, setCreateOpen] = React.useState(false)
  const setActive = useSetActiveOrganization()
  const isPending = setActive.isPending

  const active =
    organizations.find((org) => org.id === activeOrganizationId) ??
    organizations[0] ??
    null

  function switchTo(organizationId: string) {
    setOpen(false)

    if (!active || organizationId === active.id) {
      return
    }

    setActive.mutate(
      { organizationId },
      {
        onSuccess: () => router.refresh(),
        onError: (error) => toast.error(error.message),
      }
    )
  }

  if (!active) {
    return null
  }

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        {compact ? (
          <PopoverTrigger
            aria-label="Trocar de empresa"
            className="flex h-10 items-center gap-2 rounded-md px-2 transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 data-open:bg-sidebar-accent"
          >
            <OrgAvatar org={active} />
            <span className="max-w-52 truncate text-sm font-medium">
              {active.name}
            </span>
            <SwitcherIcon pending={isPending} className="size-3.5 shrink-0" />
          </PopoverTrigger>
        ) : onRail ? (
          <PopoverTrigger
            ref={triggerRef}
            data-org-switcher=""
            aria-label={`${active.name}, trocar de empresa`}
            className="flex size-10 items-center justify-center rounded-md transition-colors duration-150 outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring/50 data-open:bg-sidebar-accent"
          >
            {isPending ? (
              <SwitcherIcon pending className="size-4" />
            ) : (
              <OrgAvatar org={active} />
            )}
          </PopoverTrigger>
        ) : (
          <div className="flex w-full items-center gap-1">
            <Link
              href="/dashboard"
              data-org-switcher=""
              aria-label="Ir para o painel"
              // Padded so the avatar sits where the rail centres it.
              className="flex min-w-0 flex-1 items-center gap-2 rounded-md pr-1 pl-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <OrgAvatar org={active} />
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-sm font-medium",
                  unfoldIn
                )}
              >
                {active.name}
              </span>
            </Link>

            <PopoverTrigger
              ref={triggerRef}
              data-org-switcher=""
              aria-label="Trocar de empresa"
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 data-open:bg-sidebar-accent data-open:text-foreground",
                unfoldIn
              )}
            >
              <SwitcherIcon pending={isPending} className="size-3.5" />
            </PopoverTrigger>
          </div>
        )}

        <PopoverContent
          align={compact ? "center" : "start"}
          alignOffset={compact ? 0 : -8}
          sideOffset={8}
          className={cn(
            "w-88 gap-0 p-0",
            compact && "w-[calc(100vw-2rem)] max-w-88"
          )}
        >
          <PopoverTitle className="sr-only">Empresas</PopoverTitle>
          <PopoverDescription className="sr-only">
            Escolha a empresa ativa ou crie uma nova
          </PopoverDescription>

          <Command>
            <div className={cn("flex items-center border-b pr-3", FLAT_INPUT)}>
              <CommandInput placeholder="Buscar empresa..." />
              <Kbd className="shrink-0">Esc</Kbd>
            </div>

            <CommandList className="max-h-72">
              <CommandEmpty className="px-3 py-10 text-center">
                <span className="mx-auto mb-3 flex size-9 items-center justify-center rounded-md border">
                  <HugeiconsIcon
                    icon={UserGroupIcon}
                    strokeWidth={2}
                    className="size-4 text-muted-foreground"
                  />
                </span>
                <span className="block text-sm text-balance text-muted-foreground">
                  Nenhuma empresa encontrada.
                </span>
              </CommandEmpty>

              <CommandGroup className="p-1">
                {organizations.map((org) => (
                  <CommandItem
                    key={org.id}
                    value={org.name}
                    onSelect={() => switchTo(org.id)}
                    disabled={isPending}
                    className="h-10 gap-2.5"
                  >
                    <OrgAvatar org={org} muted={org.id !== active.id} />
                    <span className="min-w-0 flex-1 truncate">{org.name}</span>
                    {org.id === active.id ? (
                      <HugeiconsIcon
                        icon={Tick02Icon}
                        strokeWidth={2}
                        className="size-4 shrink-0"
                      />
                    ) : null}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>

          <div className="border-t p-1">
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left transition-colors duration-150 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
              onClick={() => {
                setOpen(false)
                setCreateOpen(true)
              }}
            >
              <HugeiconsIcon
                icon={Add01Icon}
                strokeWidth={2}
                className="size-4 shrink-0 text-muted-foreground"
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium">Criar empresa</span>
                <span className="block text-xs text-muted-foreground">
                  Trabalhe com sua equipe em outro espaço
                </span>
              </span>
            </button>
          </div>
        </PopoverContent>
      </Popover>

      <CreateOrganizationDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
    </>
  )
}

"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { CheckIcon, ChevronsUpDownIcon, PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { CreateOrganizationDialog } from "@/components/layout/create-organization-dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useSetActiveOrganization } from "@/hooks/use-organizations"
import { cn } from "@/lib/utils"
import type { OrganizationSummary } from "@/server/organizations/organization-schema"

type OrgSwitcherProps = {
  organizations: OrganizationSummary[]
  activeOrganizationId: string
}

function OrgMark({
  org,
  muted = false,
}: {
  org: OrganizationSummary
  muted?: boolean
}) {
  return (
    <Avatar className="size-5 rounded-[6px] after:rounded-[6px]">
      {org.logo ? (
        <AvatarImage src={org.logo} alt="" className="rounded-[6px]" />
      ) : null}
      <AvatarFallback
        className={cn(
          "rounded-[6px] font-heading text-[11px] font-semibold transition-colors duration-150",
          muted
            ? "bg-muted text-muted-foreground"
            : "bg-foreground text-background"
        )}
      >
        {org.name.charAt(0)}
      </AvatarFallback>
    </Avatar>
  )
}

export function OrgSwitcher({
  organizations,
  activeOrganizationId,
}: OrgSwitcherProps) {
  const router = useRouter()
  const { isMobile } = useSidebar()
  const [createOpen, setCreateOpen] = React.useState(false)
  const setActive = useSetActiveOrganization()

  const activeOrganization =
    organizations.find((org) => org.id === activeOrganizationId) ??
    organizations[0] ??
    null

  const isPending = setActive.isPending

  function handleSwitch(organizationId: string) {
    if (!activeOrganization || organizationId === activeOrganization.id) return

    setActive.mutate(
      { organizationId },
      {
        onSuccess: () => router.refresh(),
        onError: (error) => toast.error(error.message),
      }
    )
  }

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={isPending}
              render={
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                  disabled={isPending}
                />
              }
            >
              {activeOrganization ? (
                <OrgMark org={activeOrganization} />
              ) : (
                <span
                  aria-hidden
                  className="flex size-5 shrink-0 items-center justify-center rounded-[6px] border border-dashed border-muted-foreground/50"
                >
                  <PlusIcon className="size-3 text-muted-foreground" />
                </span>
              )}
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">
                  {activeOrganization?.name ?? "Organização"}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  Organização ativa
                </span>
              </div>
              <ChevronsUpDownIcon className="ml-auto" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="w-64"
              align="start"
              side={isMobile ? "bottom" : "right"}
              sideOffset={4}
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel>Organizações</DropdownMenuLabel>
                {organizations.map((org) => (
                  <DropdownMenuItem
                    key={org.id}
                    disabled={isPending}
                    onClick={() => handleSwitch(org.id)}
                  >
                    <OrgMark
                      org={org}
                      muted={org.id !== activeOrganization?.id}
                    />
                    <span className="truncate">{org.name}</span>
                    {org.id === activeOrganization?.id ? (
                      <CheckIcon className="ml-auto size-4 text-muted-foreground" />
                    ) : null}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={isPending}
                onClick={() => setCreateOpen(true)}
              >
                <span
                  aria-hidden
                  className="flex size-5 shrink-0 items-center justify-center rounded-[6px] border border-dashed border-muted-foreground/50"
                >
                  <PlusIcon className="size-3 text-muted-foreground" />
                </span>
                Criar organização
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      <CreateOrganizationDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
    </>
  )
}

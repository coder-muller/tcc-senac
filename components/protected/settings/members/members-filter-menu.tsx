"use client"

import {
  CrownIcon,
  ShieldIcon,
  SlidersHorizontalIcon,
  UserIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import {
  memberRoleFilters,
  memberSorts,
  type MemberRoleFilter,
  type MemberSort,
} from "@/server/organizations/organization-schema"
import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const roleOptions: {
  value: MemberRoleFilter
  label: string
  icon: typeof CrownIcon
}[] = [
  { value: "owner", label: "Dono", icon: CrownIcon },
  { value: "admin", label: "Administrador", icon: ShieldIcon },
  { value: "member", label: "Membro", icon: UserIcon },
]

const sortOptions: { value: MemberSort; label: string }[] = [
  { value: "name", label: "Nome" },
  { value: "joined", label: "Entrada" },
]

type MembersFilterMenuProps = {
  roles: MemberRoleFilter[]
  sort: MemberSort
  onRolesChange: (roles: MemberRoleFilter[]) => void
  onSortChange: (sort: MemberSort) => void
}

export function MembersFilterMenu({
  roles,
  sort,
  onRolesChange,
  onSortChange,
}: MembersFilterMenuProps) {
  const isFiltering = roles.length !== memberRoleFilters.length

  function handleRoleCheckedChange(role: MemberRoleFilter, checked: boolean) {
    const next = memberRoleFilters.filter((item) =>
      item === role ? checked : roles.includes(item)
    )

    // No roles would read as every role once it hits the URL; keep the
    // last one checked instead of flipping the list back to "all".
    if (next.length === 0) return

    onRolesChange(next)
  }

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={<DropdownMenuTrigger />}
          className={cn(
            buttonVariants({ variant: "outline", size: "icon" }),
            "relative shrink-0 bg-card"
          )}
        >
          <SlidersHorizontalIcon />
          {isFiltering ? (
            <span
              aria-hidden
              className="absolute -top-1 -right-1 size-2.5 rounded-full bg-primary ring-2 ring-background motion-safe:animate-in motion-safe:duration-200 motion-safe:zoom-in-50"
            />
          ) : null}
          <span className="sr-only">Filtrar e ordenar</span>
        </TooltipTrigger>
        <TooltipContent>Filtrar e ordenar</TooltipContent>
      </Tooltip>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Filtrar por</DropdownMenuLabel>
          {roleOptions.map((option) => {
            const Icon = option.icon

            return (
              <DropdownMenuCheckboxItem
                key={option.value}
                closeOnClick={false}
                checked={roles.includes(option.value)}
                onCheckedChange={(checked) =>
                  handleRoleCheckedChange(option.value, checked)
                }
              >
                <Icon />
                {option.label}
              </DropdownMenuCheckboxItem>
            )
          })}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuLabel>Ordenar por</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={sort}
            onValueChange={(value) => {
              const option = memberSorts.find((item) => item === value)
              if (option && option !== sort) {
                onSortChange(option)
              }
            }}
          >
            {sortOptions.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

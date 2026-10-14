"use client"

import { Fragment } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { FilterHorizontalIcon } from "@hugeicons/core-free-icons"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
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

export type FilterOption<Value extends string> = {
  value: Value
  label: string
}

export type FilterGroup<Value extends string = string> = {
  label: string
  value: Value
  options: readonly FilterOption<Value>[]
  onChange: (value: Value) => void
}

type ListFilterMenuProps = {
  /** Lights the badge on the trigger when something is narrowing the list. */
  isFiltering: boolean
  groups: FilterGroup[]
}

/**
 * The dot on the trigger saying something narrows the list. It stays mounted
 * so it can shrink away the same way it grew in; unmounting would cut it.
 * The ring cuts it out of the border so it reads as on top, not inside.
 */
export function ListFilterBadge({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden
      data-active={active || undefined}
      className="absolute -top-1 -right-1 size-2.5 scale-50 rounded-full bg-primary opacity-0 ring-2 ring-background transition-[opacity,scale] duration-200 ease-out-strong motion-reduce:scale-100 motion-reduce:transition-opacity data-active:scale-100 data-active:opacity-100"
    />
  )
}

/** One icon button holding every radio group a list filters and sorts by. */
export function ListFilterMenu({ isFiltering, groups }: ListFilterMenuProps) {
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
          <HugeiconsIcon icon={FilterHorizontalIcon} strokeWidth={2} />
          <ListFilterBadge active={isFiltering} />
          <span className="sr-only">Filtrar e ordenar</span>
        </TooltipTrigger>
        <TooltipContent>Filtrar e ordenar</TooltipContent>
      </Tooltip>

      <DropdownMenuContent align="end" className="w-56">
        {groups.map((group, index) => (
          <Fragment key={group.label}>
            {index > 0 ? <DropdownMenuSeparator /> : null}
            <DropdownMenuGroup>
              <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={group.value}
                onValueChange={(value) => {
                  const option = group.options.find(
                    (item) => item.value === value
                  )
                  if (option && option.value !== group.value) {
                    group.onChange(option.value)
                  }
                }}
              >
                {group.options.map((option) => (
                  <DropdownMenuRadioItem
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

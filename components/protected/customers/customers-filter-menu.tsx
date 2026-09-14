"use client"

import { SlidersHorizontalIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import type {
  CustomerInstallmentFilter,
  CustomerSort,
} from "@/server/customers/customer-schema"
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

const statusOptions: { value: CustomerInstallmentFilter; label: string }[] = [
  { value: "all", label: "Todos os clientes" },
  { value: "open", label: "Parcelas em aberto" },
  { value: "overdue", label: "Parcelas atrasadas" },
]

const sortOptions: { value: CustomerSort; label: string }[] = [
  { value: "name", label: "Nome" },
  { value: "created", label: "Mais recentes" },
]

function isStatus(value: unknown): value is CustomerInstallmentFilter {
  return statusOptions.some((option) => option.value === value)
}

function isSort(value: unknown): value is CustomerSort {
  return sortOptions.some((option) => option.value === value)
}

type CustomersFilterMenuProps = {
  status: CustomerInstallmentFilter
  sort: CustomerSort
  onStatusChange: (value: CustomerInstallmentFilter) => void
  onSortChange: (value: CustomerSort) => void
}

export function CustomersFilterMenu({
  status,
  sort,
  onStatusChange,
  onSortChange,
}: CustomersFilterMenuProps) {
  const isFiltering = status !== "all"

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
          {/* Sits on the corner like a notification badge; the ring cuts it
              out of the border so it reads as on top, not inside. */}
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
          <DropdownMenuRadioGroup
            value={status}
            onValueChange={(value) => {
              if (isStatus(value) && value !== status) onStatusChange(value)
            }}
          >
            {statusOptions.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuLabel>Ordenar por</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={sort}
            onValueChange={(value) => {
              if (isSort(value) && value !== sort) onSortChange(value)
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

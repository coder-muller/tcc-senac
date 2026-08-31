"use client"

import { ListFilterIcon } from "lucide-react"

import type { CustomerInstallmentFilter } from "@/server/customers/customer-schema"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const statusOptions: { value: CustomerInstallmentFilter; label: string }[] = [
  { value: "all", label: "Todos os clientes" },
  { value: "open", label: "Parcelas em aberto" },
  { value: "overdue", label: "Parcelas atrasadas" },
]

function isStatus(value: unknown): value is CustomerInstallmentFilter {
  return statusOptions.some((option) => option.value === value)
}

type CustomersStatusFilterProps = {
  value: CustomerInstallmentFilter
  onChange: (value: CustomerInstallmentFilter) => void
}

export function CustomersStatusFilter({
  value,
  onChange,
}: CustomersStatusFilterProps) {
  return (
    <Select
      items={statusOptions}
      value={value}
      onValueChange={(next) => {
        if (!isStatus(next) || next === value) return
        onChange(next)
      }}
    >
      <SelectTrigger
        className="w-full md:w-fit"
        aria-label="Filtrar clientes por parcelas"
      >
        <ListFilterIcon className="text-muted-foreground" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="end">
        <SelectGroup>
          {statusOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

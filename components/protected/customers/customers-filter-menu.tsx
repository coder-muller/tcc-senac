"use client"

import type {
  CustomerInstallmentFilter,
  CustomerSort,
} from "@/server/customers/customer-schema"

import {
  ListFilterMenu,
  type FilterOption,
} from "@/components/protected/list/list-filter-menu"

const statusOptions: FilterOption<CustomerInstallmentFilter>[] = [
  { value: "all", label: "Todos os clientes" },
  { value: "open", label: "Parcelas em aberto" },
  { value: "overdue", label: "Parcelas atrasadas" },
]

const sortOptions: FilterOption<CustomerSort>[] = [
  { value: "name", label: "Nome" },
  { value: "created", label: "Mais recentes" },
]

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
  return (
    <ListFilterMenu
      isFiltering={status !== "all"}
      groups={[
        {
          label: "Filtrar por",
          value: status,
          options: statusOptions,
          onChange: (value) =>
            onStatusChange(value as CustomerInstallmentFilter),
        },
        {
          label: "Ordenar por",
          value: sort,
          options: sortOptions,
          onChange: (value) => onSortChange(value as CustomerSort),
        },
      ]}
    />
  )
}

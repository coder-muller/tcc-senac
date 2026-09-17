"use client"

import type {
  CustomerInstallmentFilter,
  CustomerSort,
} from "@/server/customers/customer-schema"

import { CustomersFilterMenu } from "./customers-filter-menu"
import { ListToolbar } from "@/components/protected/list/list-toolbar"

type CustomersToolbarProps = {
  search: string
  onSearchChange: (value: string) => void
  status: CustomerInstallmentFilter
  sort: CustomerSort
  onStatusChange: (value: CustomerInstallmentFilter) => void
  onSortChange: (value: CustomerSort) => void
  selectedCount: number
  onDeleteSelected: () => void
  onClearSelection: () => void
  hotkeysEnabled: boolean
}

export function CustomersToolbar({
  search,
  onSearchChange,
  status,
  sort,
  onStatusChange,
  onSortChange,
  selectedCount,
  onDeleteSelected,
  onClearSelection,
  hotkeysEnabled,
}: CustomersToolbarProps) {
  return (
    <ListToolbar
      search={search}
      onSearchChange={onSearchChange}
      placeholder="Buscar cliente"
      searchLabel="Buscar cliente por nome, e-mail, telefone ou documento"
      selectedCount={selectedCount}
      selectionLabel="Ações para os clientes selecionados"
      onDeleteSelected={onDeleteSelected}
      onClearSelection={onClearSelection}
      hotkeysEnabled={hotkeysEnabled}
    >
      <CustomersFilterMenu
        status={status}
        sort={sort}
        onStatusChange={onStatusChange}
        onSortChange={onSortChange}
      />
    </ListToolbar>
  )
}

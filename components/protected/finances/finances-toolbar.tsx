"use client"

import {
  ListFilterMenu,
  type FilterOption,
} from "@/components/protected/list/list-filter-menu"
import { ListToolbar } from "@/components/protected/list/list-toolbar"
import type { TransactionSort } from "@/server/transactions/transaction-schema"

import { TRANSACTION_TYPE_LABEL } from "./transaction-labels"

export type TransactionTypeFilter = "ALL" | "INCOME" | "EXPENSE"

const typeOptions: FilterOption<TransactionTypeFilter>[] = [
  { value: "ALL", label: "Todas" },
  { value: "INCOME", label: TRANSACTION_TYPE_LABEL.INCOME },
  { value: "EXPENSE", label: TRANSACTION_TYPE_LABEL.EXPENSE },
]

const sortOptions: FilterOption<TransactionSort>[] = [
  { value: "DATE", label: "Data" },
  { value: "AMOUNT", label: "Valor" },
]

type FinancesToolbarProps = {
  search: string
  onSearchChange: (value: string) => void
  type: TransactionTypeFilter
  sort: TransactionSort
  onTypeChange: (value: TransactionTypeFilter) => void
  onSortChange: (value: TransactionSort) => void
  selectedCount: number
  onDeleteSelected: () => void
  onClearSelection: () => void
  hotkeysEnabled: boolean
}

export function FinancesToolbar({
  search,
  onSearchChange,
  type,
  sort,
  onTypeChange,
  onSortChange,
  selectedCount,
  onDeleteSelected,
  onClearSelection,
  hotkeysEnabled,
}: FinancesToolbarProps) {
  return (
    <ListToolbar
      search={search}
      onSearchChange={onSearchChange}
      placeholder="Buscar transação"
      searchLabel="Buscar transação por descrição"
      selectedCount={selectedCount}
      selectionLabel="Ações para as transações selecionadas"
      onDeleteSelected={onDeleteSelected}
      onClearSelection={onClearSelection}
      hotkeysEnabled={hotkeysEnabled}
    >
      <ListFilterMenu
        isFiltering={type !== "ALL"}
        groups={[
          {
            label: "Filtrar por",
            value: type,
            options: typeOptions,
            onChange: (value) => onTypeChange(value as TransactionTypeFilter),
          },
          {
            label: "Ordenar por",
            value: sort,
            options: sortOptions,
            onChange: (value) => onSortChange(value as TransactionSort),
          },
        ]}
      />
    </ListToolbar>
  )
}

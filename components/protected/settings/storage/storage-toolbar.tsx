"use client"

import {
  ListFilterMenu,
  type FilterOption,
} from "@/components/protected/list/list-filter-menu"
import { ListToolbar } from "@/components/protected/list/list-toolbar"
import type {
  CustomerDocumentFilter,
  OrganizationStorageSort,
} from "@/server/documents/document-schema"

const typeOptions: FilterOption<CustomerDocumentFilter>[] = [
  { value: "all", label: "Todos" },
  { value: "image", label: "Imagens" },
  { value: "pdf", label: "PDFs" },
]

const sortOptions: FilterOption<OrganizationStorageSort>[] = [
  { value: "size", label: "Maior tamanho" },
  { value: "recent", label: "Mais recentes" },
  { value: "name", label: "Nome" },
]

type StorageToolbarProps = {
  search: string
  onSearchChange: (value: string) => void
  type: CustomerDocumentFilter
  sort: OrganizationStorageSort
  onTypeChange: (value: CustomerDocumentFilter) => void
  onSortChange: (value: OrganizationStorageSort) => void
  selectedCount: number
  onDeleteSelected: () => void
  onClearSelection: () => void
  hotkeysEnabled: boolean
}

export function StorageToolbar({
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
}: StorageToolbarProps) {
  return (
    <ListToolbar
      search={search}
      onSearchChange={onSearchChange}
      placeholder="Buscar arquivos ou clientes"
      searchLabel="Buscar por nome do arquivo ou do cliente"
      selectedCount={selectedCount}
      selectionLabel="Ações para os arquivos selecionados"
      onDeleteSelected={onDeleteSelected}
      onClearSelection={onClearSelection}
      hotkeysEnabled={hotkeysEnabled}
    >
      <ListFilterMenu
        isFiltering={type !== "all"}
        groups={[
          {
            label: "Filtrar por",
            value: type,
            options: typeOptions,
            onChange: (value) => onTypeChange(value as CustomerDocumentFilter),
          },
          {
            label: "Ordenar por",
            value: sort,
            options: sortOptions,
            onChange: (value) => onSortChange(value as OrganizationStorageSort),
          },
        ]}
      />
    </ListToolbar>
  )
}

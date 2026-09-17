"use client"

import type {
  MemberRoleFilter,
  MemberSort,
} from "@/server/organizations/organization-schema"
import { ListToolbar } from "@/components/protected/list/list-toolbar"

import { MembersFilterMenu } from "./members-filter-menu"

type MembersToolbarProps = {
  search: string
  onSearchChange: (value: string) => void
  roles: MemberRoleFilter[]
  sort: MemberSort
  onRolesChange: (roles: MemberRoleFilter[]) => void
  onSortChange: (sort: MemberSort) => void
  selectedCount: number
  onDeleteSelected: () => void
  onClearSelection: () => void
  hotkeysEnabled: boolean
}

export function MembersToolbar({
  search,
  onSearchChange,
  roles,
  sort,
  onRolesChange,
  onSortChange,
  selectedCount,
  onDeleteSelected,
  onClearSelection,
  hotkeysEnabled,
}: MembersToolbarProps) {
  return (
    <ListToolbar
      search={search}
      onSearchChange={onSearchChange}
      placeholder="Buscar membros"
      searchLabel="Buscar membros por nome ou e-mail"
      selectedCount={selectedCount}
      selectionLabel="Ações para os membros selecionados"
      deleteLabel="Remover"
      onDeleteSelected={onDeleteSelected}
      onClearSelection={onClearSelection}
      hotkeysEnabled={hotkeysEnabled}
    >
      <MembersFilterMenu
        roles={roles}
        sort={sort}
        onRolesChange={onRolesChange}
        onSortChange={onSortChange}
      />
    </ListToolbar>
  )
}

"use client"

import type { AuditLevelFilter } from "@/server/audit/audit-schema"

import {
  ListFilterMenu,
  type FilterOption,
} from "@/components/protected/list/list-filter-menu"

const levelOptions: FilterOption<AuditLevelFilter>[] = [
  { value: "all", label: "Todos os registros" },
  { value: "medium", label: "Médio ou alto" },
  { value: "high", label: "Somente alto" },
]

type AuditFilterMenuProps = {
  level: AuditLevelFilter
  onLevelChange: (value: AuditLevelFilter) => void
}

export function AuditFilterMenu({
  level,
  onLevelChange,
}: AuditFilterMenuProps) {
  return (
    <ListFilterMenu
      isFiltering={level !== "all"}
      groups={[
        {
          label: "Impacto",
          value: level,
          options: levelOptions,
          onChange: (value) => onLevelChange(value as AuditLevelFilter),
        },
      ]}
    />
  )
}

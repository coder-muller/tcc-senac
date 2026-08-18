"use client"

import { SearchIcon, SearchXIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

type FinancesNoResultStateProps = {
  search: string
  hasTypeFilter: boolean
  onClearFilters: () => void
}

export function FinancesNoResultState({
  search,
  hasTypeFilter,
  onClearFilters,
}: FinancesNoResultStateProps) {
  const description = search
    ? `Nenhuma transação encontrada para a busca "${search}".`
    : hasTypeFilter
      ? "Nenhuma transação deste tipo neste período."
      : "Nenhuma transação encontrada com os filtros atuais."

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchIcon />
        </EmptyMedia>
        <EmptyTitle>Nenhuma transação encontrada</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={onClearFilters}>
          <SearchXIcon data-icon="inline-start" />
          <span className="hidden md:inline">Limpar filtros</span>
          <span className="md:hidden">Limpar</span>
        </Button>
      </EmptyContent>
    </Empty>
  )
}

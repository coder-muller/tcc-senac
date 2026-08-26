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

type AuditLogsNoResultStateProps = {
  search: string
  onClearSearch: () => void
}

export function AuditLogsNoResultState({
  search,
  onClearSearch,
}: AuditLogsNoResultStateProps) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchIcon />
        </EmptyMedia>
        <EmptyTitle>Nenhum registro encontrado</EmptyTitle>
        <EmptyDescription>
          Nenhum registro encontrado para a busca{" "}
          <span className="font-medium text-foreground">
            &quot;{search}&quot;
          </span>
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={onClearSearch}>
          <SearchXIcon data-icon="inline-start" />
          <span className="hidden md:inline">Limpar busca</span>
          <span className="md:hidden">Limpar</span>
        </Button>
      </EmptyContent>
    </Empty>
  )
}

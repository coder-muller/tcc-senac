"use client"

import { PlusIcon, WalletIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"

type FinancesEmptyStateProps = {
  onCreate: () => void
  canCreate?: boolean
}

export function FinancesEmptyState({
  onCreate,
  canCreate = true,
}: FinancesEmptyStateProps) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <WalletIcon />
        </EmptyMedia>
        <EmptyTitle>Nenhuma transação lançada</EmptyTitle>
        <EmptyDescription>
          Registre a primeira receita ou despesa para acompanhar o mês.
        </EmptyDescription>
      </EmptyHeader>
      {canCreate ? (
        <EmptyContent>
          <Button onClick={onCreate} aria-keyshortcuts="n">
            <PlusIcon data-icon="inline-start" />
            <span className="sm:hidden">Nova</span>
            <span className="hidden sm:inline">Nova transação</span>
            <ShortcutKbd keys={["n"]} data-icon="inline-end" />
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  )
}

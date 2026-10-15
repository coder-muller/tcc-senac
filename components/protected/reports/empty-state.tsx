"use client"

import type { TransactionType } from "@/lib/db/schema"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { HugeiconsIcon } from "@hugeicons/react"
import { PieChartIcon, ChartColumnIcon } from "@hugeicons/core-free-icons"

const CATEGORY_COPY: Record<
  TransactionType,
  { title: string; description: string }
> = {
  EXPENSE: {
    title: "Nenhuma despesa neste período",
    description: "Categorias de despesa aparecem aqui.",
  },
  INCOME: {
    title: "Nenhuma receita neste período",
    description: "Categorias de receita aparecem aqui.",
  },
}

type ReportsSeriesEmptyStateProps = {
  className?: string
}

export function ReportsSeriesEmptyState({
  className,
}: ReportsSeriesEmptyStateProps) {
  return (
    <Empty className={className}>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <HugeiconsIcon icon={ChartColumnIcon} strokeWidth={2} />
        </EmptyMedia>
        <EmptyTitle>Nenhuma movimentação neste período</EmptyTitle>
        <EmptyDescription>
          Quando houver receitas ou despesas, elas aparecem aqui.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

type ReportsCategoryBreakdownEmptyStateProps = {
  type: TransactionType
  className?: string
}

export function ReportsCategoryBreakdownEmptyState({
  type,
  className,
}: ReportsCategoryBreakdownEmptyStateProps) {
  const copy = CATEGORY_COPY[type]

  return (
    <Empty className={className}>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <HugeiconsIcon icon={PieChartIcon} strokeWidth={2} />
        </EmptyMedia>
        <EmptyTitle>{copy.title}</EmptyTitle>
        <EmptyDescription>{copy.description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

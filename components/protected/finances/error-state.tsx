"use client"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { HugeiconsIcon } from "@hugeicons/react"
import { AlertCircleIcon, ReloadIcon } from "@hugeicons/core-free-icons"

type FinancesErrorStateProps = {
  onRetry: () => void
  title?: string
}

export function FinancesErrorState({
  onRetry,
  title = "Não foi possível carregar as transações",
}: FinancesErrorStateProps) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <HugeiconsIcon
            icon={AlertCircleIcon}
            strokeWidth={2}
            className="text-destructive"
          />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>
          Tente recarregar a página ou contate o suporte.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" onClick={onRetry}>
          <HugeiconsIcon
            icon={ReloadIcon}
            strokeWidth={2}
            data-icon="inline-start"
          />
          Recarregar
        </Button>
      </EmptyContent>
    </Empty>
  )
}

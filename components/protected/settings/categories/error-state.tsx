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

type CategoriesErrorStateProps = {
  onRetry: () => void
}

export function CategoriesErrorState({ onRetry }: CategoriesErrorStateProps) {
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
        <EmptyTitle>Não foi possível carregar as categorias</EmptyTitle>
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

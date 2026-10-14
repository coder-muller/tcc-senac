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

type ListErrorStateProps = {
  title: string
  onRetry: () => void
}

export function ListErrorState({ title, onRetry }: ListErrorStateProps) {
  return (
    <Empty className="border-0">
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
          Tente recarregar a página ou contate o suporte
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

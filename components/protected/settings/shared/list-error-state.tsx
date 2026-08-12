"use client"

import { AlertTriangleIcon, RefreshCcwIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

type ListErrorStateProps = {
  title: string
  onRetry: () => void
}

export function ListErrorState({ title, onRetry }: ListErrorStateProps) {
  return (
    <Empty className="border-0">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <AlertTriangleIcon className="text-destructive" />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>
          Tente recarregar a página ou contate o suporte
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" onClick={onRetry}>
          <RefreshCcwIcon data-icon="inline-start" />
          Recarregar
        </Button>
      </EmptyContent>
    </Empty>
  )
}

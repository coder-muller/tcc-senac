"use client"

import { AlertTriangleIcon, RefreshCcwIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

type ReportsErrorStateProps = {
  title?: string
  description?: string
  className?: string
  onRetry?: () => void
}

export function ReportsErrorState({
  title = "Não foi possível carregar os relatórios",
  description = "Tente recarregar a página ou contate o suporte.",
  className,
  onRetry,
}: ReportsErrorStateProps) {
  return (
    <Empty className={cn("border", className)}>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <AlertTriangleIcon className="text-destructive" />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {onRetry ? (
        <EmptyContent>
          <Button variant="outline" onClick={onRetry}>
            <RefreshCcwIcon data-icon="inline-start" />
            Recarregar
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  )
}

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

type CustomersErrorStateProps = {
  onRetry: () => void
}

export function CustomersErrorState({ onRetry }: CustomersErrorStateProps) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <AlertTriangleIcon className="text-destructive" />
        </EmptyMedia>
        <EmptyTitle>Não foi possível carregar os clientes</EmptyTitle>
        <EmptyDescription>
          Tente recarregar a página ou contate o suporte.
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

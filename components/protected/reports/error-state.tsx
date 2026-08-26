import { AlertTriangleIcon } from "lucide-react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

type ReportsErrorStateProps = {
  title?: string
  description?: string
}

export function ReportsErrorState({
  title = "Não foi possível carregar os relatórios",
  description = "Tente recarregar a página ou contate o suporte.",
}: ReportsErrorStateProps) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <AlertTriangleIcon className="text-destructive" />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

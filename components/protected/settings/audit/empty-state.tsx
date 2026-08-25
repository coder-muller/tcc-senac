import { ScrollTextIcon } from "lucide-react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export function AuditLogsEmptyState() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ScrollTextIcon />
        </EmptyMedia>
        <EmptyTitle>Nenhum registro ainda</EmptyTitle>
        <EmptyDescription>
          As ações de criar, editar e excluir desta organização aparecem aqui.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

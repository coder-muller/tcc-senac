import { Building2Icon } from "lucide-react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export function AdminOrganizationsEmptyState() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Building2Icon />
        </EmptyMedia>
        <EmptyTitle>Nenhuma organização ainda</EmptyTitle>
        <EmptyDescription>
          Organizações criadas na plataforma aparecem aqui.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

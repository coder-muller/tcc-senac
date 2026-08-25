import { UsersIcon } from "lucide-react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export function AdminUsersEmptyState() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UsersIcon />
        </EmptyMedia>
        <EmptyTitle>Nenhum usuário ainda</EmptyTitle>
        <EmptyDescription>
          Contas criadas na plataforma aparecem aqui.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

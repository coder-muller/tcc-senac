"use client"

import { LockIcon } from "lucide-react"

import { ListEmptyState } from "@/components/protected/settings/shared/list-empty-state"
import { Card, CardContent } from "@/components/ui/card"

export function FinancesLockedState() {
  return (
    <Card size="sm">
      <CardContent>
        <ListEmptyState
          icon={LockIcon}
          title="Acesso restrito"
          description="Somente administradores podem ver as finanças desta organização."
        />
      </CardContent>
    </Card>
  )
}

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { HugeiconsIcon } from "@hugeicons/react"
import { SquareLock02Icon } from "@hugeicons/core-free-icons"

export function ReportsLockedState() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <HugeiconsIcon icon={SquareLock02Icon} strokeWidth={2} />
        </EmptyMedia>
        <EmptyTitle>Acesso restrito</EmptyTitle>
        <EmptyDescription>
          Somente o dono e os administradores podem ver os relatórios desta
          empresa.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

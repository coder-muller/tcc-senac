"use client"

import Link from "next/link"

import {
  customerOdontogramHref,
  formatOdontogramTarget,
} from "@/lib/odontogram"
import type { CustomerHistoryEntry } from "@/server/customers/customer-history-schema"
import { Badge } from "@/components/ui/badge"

type HistoryOdontogramBadgeProps = {
  customerId: string
  entry: Pick<CustomerHistoryEntry, "toothFdi" | "toothSurfaces">
}

export function HistoryOdontogramBadge({
  customerId,
  entry,
}: HistoryOdontogramBadgeProps) {
  if (!entry.toothFdi) return null

  const label = formatOdontogramTarget(entry.toothFdi, entry.toothSurfaces)
  const href = customerOdontogramHref(
    customerId,
    entry.toothFdi,
    entry.toothSurfaces.length === 1 ? entry.toothSurfaces[0] : null
  )

  return (
    <Badge
      variant="outline"
      render={<Link href={href} />}
      className="mt-1 max-w-full font-normal"
    >
      <span className="truncate">{label}</span>
    </Badge>
  )
}

import { ArrowDownLeftIcon, ArrowUpRightIcon } from "lucide-react"

import type { TransactionType } from "@/lib/db/schema"
import { cn } from "@/lib/utils"

import { TRANSACTION_TYPE_LABEL } from "./transaction-labels"

const TYPE_ICON = {
  INCOME: ArrowDownLeftIcon,
  EXPENSE: ArrowUpRightIcon,
} as const

type TransactionTypeIconProps = {
  type: TransactionType
  className?: string
}

export function TransactionTypeIcon({
  type,
  className,
}: TransactionTypeIconProps) {
  const Icon = TYPE_ICON[type]

  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground [&_svg:not([class*='size-'])]:size-3.5",
        type === "EXPENSE" && "bg-destructive/10 text-destructive",
        className
      )}
      aria-label={TRANSACTION_TYPE_LABEL[type]}
    >
      <Icon />
    </span>
  )
}

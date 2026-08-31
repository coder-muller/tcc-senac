import type { ReactNode } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type CustomerAnamnesisSectionProps = {
  title: string
  answered: number
  total: number
  children: ReactNode
}

export function CustomerAnamnesisSection({
  title,
  answered,
  total,
  children,
}: CustomerAnamnesisSectionProps) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b py-3.5">
        <CardTitle className="truncate text-sm">{title}</CardTitle>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {answered} / {total}
        </span>
      </CardHeader>
      <CardContent className="divide-y p-0">{children}</CardContent>
    </Card>
  )
}

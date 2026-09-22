import type { ReactNode } from "react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type OrganizationSwitchListCardProps = {
  title: string
  description: string
  badge?: string
  children: ReactNode
}

export function OrganizationSwitchListCard({
  title,
  description,
  badge,
  children,
}: OrganizationSwitchListCardProps) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b py-(--card-spacing)">
        <CardTitle className="flex items-center gap-2">
          <span>{title}</span>
          {badge ? (
            <Badge
              variant="outline"
              className="font-normal text-muted-foreground"
            >
              {badge}
            </Badge>
          ) : null}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="gap-0 divide-y p-0">{children}</CardContent>
    </Card>
  )
}

import type { ReactNode } from "react"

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
  children: ReactNode
}

export function OrganizationSwitchListCard({
  title,
  description,
  children,
}: OrganizationSwitchListCardProps) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b py-(--card-spacing)">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="gap-0 divide-y p-0">{children}</CardContent>
    </Card>
  )
}

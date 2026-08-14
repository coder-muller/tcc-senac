"use client"

import type { LucideIcon } from "lucide-react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

type CustomerComingSoonPanelProps = {
  id: string
  labelledBy: string
  icon: LucideIcon
  title: string
  description: string
}

export function CustomerComingSoonPanel({
  id,
  labelledBy,
  icon: Icon,
  title,
  description,
}: CustomerComingSoonPanelProps) {
  return (
    <section role="tabpanel" id={id} aria-labelledby={labelledBy}>
      <Empty className="border-0">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Icon />
          </EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </section>
  )
}

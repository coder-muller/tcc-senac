"use client"

import { PlusIcon, UsersIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"

type CustomersEmptyStateProps = {
  onCreate: () => void
  canCreate?: boolean
}

export function CustomersEmptyState({
  onCreate,
  canCreate = true,
}: CustomersEmptyStateProps) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UsersIcon />
        </EmptyMedia>
        <EmptyTitle>Nenhum cliente cadastrado</EmptyTitle>
        <EmptyDescription>
          Cadastre o primeiro cliente para organizar eventos e histórico.
        </EmptyDescription>
      </EmptyHeader>
      {canCreate ? (
        <EmptyContent>
          <Button onClick={onCreate} aria-keyshortcuts="n">
            <PlusIcon data-icon="inline-start" />
            <span className="hidden md:inline">Novo cliente</span>
            <span className="md:hidden">Cliente</span>
            <ShortcutKbd keys={["n"]} data-icon="inline-end" />
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  )
}

"use client"

import { PlusIcon, TagsIcon } from "lucide-react"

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

type CategoriesEmptyStateProps = {
  onCreate: () => void
  canCreate?: boolean
}

export function CategoriesEmptyState({
  onCreate,
  canCreate = true,
}: CategoriesEmptyStateProps) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <TagsIcon />
        </EmptyMedia>
        <EmptyTitle>Nenhuma categoria cadastrada</EmptyTitle>
        <EmptyDescription>
          Cadastre categorias para organizar as transações da organização.
        </EmptyDescription>
      </EmptyHeader>
      {canCreate ? (
        <EmptyContent>
          <Button onClick={onCreate} aria-keyshortcuts="n">
            <PlusIcon data-icon="inline-start" />
            <span className="hidden md:inline">Nova categoria</span>
            <span className="md:hidden">Categoria</span>
            <ShortcutKbd keys={["n"]} data-icon="inline-end" />
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  )
}

"use client"

import { useState } from "react"
import type {
  AnamnesisQuestion,
  AnamnesisSection,
} from "@/server/anamnesis/anamnesis-schema"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import { AnamnesisQuestionRow } from "./anamnesis-question-row"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Archive02Icon,
  ArrowDownIcon,
  ArrowUpIcon,
  MoreHorizontalCircle01Icon,
  EditIcon,
  Add01Icon,
} from "@hugeicons/core-free-icons"

type AnamnesisSectionCardProps = {
  section: AnamnesisSection
  canManage: boolean
  isFirst: boolean
  isLast: boolean
  onRename: (section: AnamnesisSection) => void
  onMove: (section: AnamnesisSection, direction: -1 | 1) => void
  onArchive: (section: AnamnesisSection) => void
  onAddQuestion: (section: AnamnesisSection) => void
  onEditQuestion: (question: AnamnesisQuestion) => void
  onMoveQuestion: (question: AnamnesisQuestion, direction: -1 | 1) => void
  onArchiveQuestion: (question: AnamnesisQuestion) => void
}

export function AnamnesisSectionCard({
  section,
  canManage,
  isFirst,
  isLast,
  onRename,
  onMove,
  onArchive,
  onAddQuestion,
  onEditQuestion,
  onMoveQuestion,
  onArchiveQuestion,
}: AnamnesisSectionCardProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const questionCount = section.questions.length

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b py-3.5">
        <div className="min-w-0">
          <CardTitle className="truncate text-sm">{section.title}</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {questionCount === 1 ? "1 pergunta" : `${questionCount} perguntas`}
          </p>
        </div>
        {canManage ? (
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onAddQuestion(section)}
            >
              <HugeiconsIcon
                icon={Add01Icon}
                strokeWidth={2}
                data-icon="inline-start"
              />
              Pergunta
            </Button>
            <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Ações para ${section.title}`}
                    className="text-muted-foreground"
                  >
                    <HugeiconsIcon
                      icon={MoreHorizontalCircle01Icon}
                      strokeWidth={2}
                    />
                  </Button>
                }
              />
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => onRename(section)}>
                    <HugeiconsIcon icon={EditIcon} strokeWidth={2} />
                    Renomear
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={isFirst}
                    onClick={() => onMove(section, -1)}
                  >
                    <HugeiconsIcon icon={ArrowUpIcon} strokeWidth={2} />
                    Mover para cima
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={isLast}
                    onClick={() => onMove(section, 1)}
                  >
                    <HugeiconsIcon icon={ArrowDownIcon} strokeWidth={2} />
                    Mover para baixo
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onArchive(section)}>
                  <HugeiconsIcon icon={Archive02Icon} strokeWidth={2} />
                  Arquivar seção
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="divide-y p-0">
        {questionCount === 0 ? (
          <p className="px-(--card-spacing) py-6 text-center text-sm text-muted-foreground">
            Nenhuma pergunta nesta seção.
          </p>
        ) : (
          section.questions.map((question, index) => (
            <AnamnesisQuestionRow
              key={question.id}
              question={question}
              canManage={canManage}
              isFirst={index === 0}
              isLast={index === questionCount - 1}
              onEdit={onEditQuestion}
              onMove={onMoveQuestion}
              onArchive={onArchiveQuestion}
            />
          ))
        )}
      </CardContent>
    </Card>
  )
}

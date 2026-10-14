"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import {
  anamnesisQuestionTypeLabels,
  type AnamnesisQuestion,
} from "@/server/anamnesis/anamnesis-schema"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Archive02Icon,
  ArrowDownIcon,
  ArrowUpIcon,
  MoreHorizontalCircle01Icon,
  EditIcon,
} from "@hugeicons/core-free-icons"

type AnamnesisQuestionRowProps = {
  question: AnamnesisQuestion
  canManage: boolean
  isFirst: boolean
  isLast: boolean
  onEdit: (question: AnamnesisQuestion) => void
  onMove: (question: AnamnesisQuestion, direction: -1 | 1) => void
  onArchive: (question: AnamnesisQuestion) => void
}

export function AnamnesisQuestionRow({
  question,
  canManage,
  isFirst,
  isLast,
  onEdit,
  onMove,
  onArchive,
}: AnamnesisQuestionRowProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="group/row flex items-center gap-3 px-(--card-spacing) py-2.5">
      <span className="min-w-0 flex-1 truncate text-sm text-foreground">
        {question.label}
      </span>
      <span className="shrink-0 text-xs text-muted-foreground">
        {anamnesisQuestionTypeLabels[question.type]}
      </span>
      {canManage ? (
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Ações para ${question.label}`}
                className={cn(
                  "text-muted-foreground transition-opacity duration-150",
                  menuOpen
                    ? "opacity-100"
                    : "md:pointer-events-none md:opacity-0 md:group-hover/row:pointer-events-auto md:group-hover/row:opacity-100 md:focus-visible:pointer-events-auto md:focus-visible:opacity-100"
                )}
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
              <DropdownMenuItem onClick={() => onEdit(question)}>
                <HugeiconsIcon icon={EditIcon} strokeWidth={2} />
                Editar
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={isFirst}
                onClick={() => onMove(question, -1)}
              >
                <HugeiconsIcon icon={ArrowUpIcon} strokeWidth={2} />
                Mover para cima
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={isLast}
                onClick={() => onMove(question, 1)}
              >
                <HugeiconsIcon icon={ArrowDownIcon} strokeWidth={2} />
                Mover para baixo
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onArchive(question)}>
              <HugeiconsIcon icon={Archive02Icon} strokeWidth={2} />
              Arquivar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <div className="size-8 shrink-0" aria-hidden />
      )}
    </div>
  )
}

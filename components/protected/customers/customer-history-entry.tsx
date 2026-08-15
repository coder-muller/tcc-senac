"use client"

import { useMemo, useState } from "react"
import { MoreHorizontalIcon, PencilIcon, TrashIcon } from "lucide-react"
import { toast } from "sonner"

import { getHistoryDateBounds } from "@/lib/customers/history"
import type { CustomerHistoryEntry } from "@/server/customers/customer-history-schema"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { DatePickerInput } from "@/components/ui/date-picker-input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

type CustomerHistoryEntryItemProps = {
  entry: CustomerHistoryEntry
  isLast: boolean
  canUpdate: boolean
  canDelete: boolean
  onUpdate: (input: {
    id: string
    description: string
    occurredOn: string
  }) => Promise<unknown>
  onDelete: (id: string) => Promise<unknown>
}

export function CustomerHistoryEntryItem({
  entry,
  isLast,
  canUpdate,
  canDelete,
  onUpdate,
  onDelete,
}: CustomerHistoryEntryItemProps) {
  const { today, startMonth, endMonth } = useMemo(
    () => getHistoryDateBounds(),
    []
  )
  const [isEditing, setIsEditing] = useState(false)
  const [description, setDescription] = useState(entry.description)
  const [occurredOn, setOccurredOn] = useState(entry.occurredOn)
  const [isSaving, setIsSaving] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const showActions = canUpdate || canDelete
  const trimmed = description.trim()
  const canSave =
    trimmed.length > 0 && occurredOn.length > 0 && !isSaving && !isDeleting

  function startEditing() {
    setDescription(entry.description)
    setOccurredOn(entry.occurredOn)
    setIsEditing(true)
  }

  function cancelEditing() {
    setDescription(entry.description)
    setOccurredOn(entry.occurredOn)
    setIsEditing(false)
  }

  async function handleSave() {
    if (!canSave) return

    setIsSaving(true)

    try {
      await onUpdate({
        id: entry.id,
        description: trimmed,
        occurredOn,
      })
      setIsEditing(false)
      toast.success("Registro atualizado")
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar o registro"
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    setIsDeleting(true)

    try {
      await onDelete(entry.id)
      setDeleteOpen(false)
      toast.success("Registro excluído")
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível excluir o registro"
      )
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <li className="group/history-entry relative flex gap-3">
      {isLast ? null : (
        <span
          aria-hidden
          className="absolute top-7 bottom-0 left-3 w-px -translate-x-1/2 bg-border"
        />
      )}
      <Avatar size="sm" className="relative z-10 mt-0.5">
        <AvatarImage
          src={entry.author.image ?? undefined}
          alt={entry.author.name}
        />
        <AvatarFallback>{getInitials(entry.author.name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1 pb-5">
        <div className="flex items-start justify-between gap-2">
          <p className="truncate text-sm font-medium">{entry.author.name}</p>
          {showActions && !isEditing ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Ações do registro"
                    className="text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within/history-entry:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/history-entry:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:focus-visible:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:aria-expanded:opacity-100"
                  >
                    <MoreHorizontalIcon />
                  </Button>
                }
              />
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  {canUpdate ? (
                    <DropdownMenuItem onClick={startEditing}>
                      <PencilIcon />
                      Editar
                    </DropdownMenuItem>
                  ) : null}
                </DropdownMenuGroup>
                {canDelete ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => setDeleteOpen(true)}
                    >
                      <TrashIcon />
                      Excluir
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
        {isEditing ? (
          <div className="mt-2 flex flex-col gap-3">
            <Textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              aria-label="Editar o que aconteceu"
              maxLength={2000}
              disabled={isSaving}
              className="min-h-[72px] resize-none"
            />
            <DatePickerInput
              value={occurredOn}
              onChange={setOccurredOn}
              toDate={today}
              startMonth={startMonth}
              endMonth={endMonth}
              disabled={isSaving}
              aria-label="Data do fato"
              className="w-[10.5rem]"
            />
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                disabled={!canSave}
                onClick={() => void handleSave()}
                className="duration-[160ms] ease-out active:scale-[0.97]"
              >
                {isSaving ? <Spinner /> : null}
                {isSaving ? "Salvando..." : "Salvar"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isSaving}
                onClick={cancelEditing}
              >
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-sm whitespace-pre-wrap text-foreground/90">
            {entry.description}
          </p>
        )}
      </div>
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir registro?</AlertDialogTitle>
            <AlertDialogDescription>
              Essa ação remove este registro do histórico de forma permanente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={async (event) => {
                event.preventDefault()
                await handleDelete()
              }}
            >
              {isDeleting ? (
                <Spinner />
              ) : (
                <TrashIcon data-icon="inline-start" />
              )}
              {isDeleting ? "Excluindo..." : "Excluir registro"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  )
}

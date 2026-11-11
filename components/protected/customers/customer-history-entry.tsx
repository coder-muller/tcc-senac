"use client"

import { useState, type KeyboardEvent } from "react"
import { format } from "date-fns"
import { toast } from "sonner"

import { useHistoryComposerAttachments } from "@/hooks/use-history-composer-attachments"
import type { HistoryDateBounds } from "@/lib/customers/history"
import type { CustomerHistoryEntry } from "@/server/customers/customer-history-schema"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { DatePickerInput } from "@/components/ui/date-picker-input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"

import { RowCollapse } from "@/components/protected/list/row-collapse"
import type { RowMotion } from "@/components/protected/list/use-row-motion"

import { HistoryAttachmentChips } from "./history-attachment-chips"
import { HistoryAttachmentMenu } from "./history-attachment-menu"
import { HistoryComposerAttachments } from "./history-composer-attachments"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  MoreHorizontalCircle01Icon,
  EditIcon,
  DeleteIcon,
} from "@hugeicons/core-free-icons"

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

type HistoryUpdateInput = {
  id: string
  description: string
  occurredOn: string
  uploads: Array<{ key: string; originalName: string }>
  documentIds: string[]
}

type CustomerHistoryEntryItemProps = {
  customerId: string
  entry: CustomerHistoryEntry
  canUpdate: boolean
  canDelete: boolean
  bounds: HistoryDateBounds
  onUpdate: (input: HistoryUpdateInput) => Promise<unknown>
  onDelete: (id: string) => Promise<unknown>
  /** Collapse or expand, from the thread's `useRowMotion`. */
  motion?: RowMotion
}

function formatWrittenAt(value: Date) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : format(date, "HH:mm")
}

function HistoryEntryEditor({
  customerId,
  entry,
  bounds,
  isSaving,
  onSave,
  onCancel,
}: {
  customerId: string
  entry: CustomerHistoryEntry
  bounds: HistoryDateBounds
  isSaving: boolean
  onSave: (input: {
    description: string
    occurredOn: string
    uploads: Array<{ key: string; originalName: string }>
    documentIds: string[]
  }) => Promise<void>
  onCancel: () => void
}) {
  const { today, startMonth, endMonth } = bounds
  const [description, setDescription] = useState(entry.description)
  const [occurredOn, setOccurredOn] = useState(entry.occurredOn)
  const attachments = useHistoryComposerAttachments({
    customerId,
    initialAttachments: entry.attachments,
    disabled: isSaving,
  })

  const trimmed = description.trim()
  const canSave =
    trimmed.length > 0 &&
    occurredOn.length > 0 &&
    !isSaving &&
    attachments.attachmentsReady

  function handleSave() {
    if (!canSave) return

    void onSave({
      description: trimmed,
      occurredOn,
      uploads: attachments.payload.uploads,
      documentIds: attachments.payload.documentIds,
    })
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape") {
      event.preventDefault()
      if (!isSaving) onCancel()
      return
    }

    if (event.key !== "Enter" || (!event.metaKey && !event.ctrlKey)) return

    event.preventDefault()
    handleSave()
  }

  return (
    <Card className="mt-2 gap-0 py-0">
      <CardContent className="flex flex-col gap-2 px-4 pt-3 pb-2">
        <HistoryComposerAttachments
          items={attachments.items}
          disabled={isSaving}
          onRemoveExisting={attachments.removeExisting}
          onDismissUpload={attachments.dismissUpload}
          onRetryUpload={attachments.retryUpload}
        />
        <Textarea
          autoFocus
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Editar o que aconteceu"
          maxLength={2000}
          disabled={isSaving}
          className="min-h-[72px] resize-none border-0 bg-transparent p-0 shadow-none focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent"
        />
      </CardContent>
      <CardFooter className="flex flex-wrap items-center justify-between gap-2 px-4 pt-1 pb-3">
        <div className="flex items-center gap-2">
          <HistoryAttachmentMenu
            customerId={customerId}
            currentHistoryId={entry.id}
            attachedIds={attachments.existing.map((document) => document.id)}
            remainingSlots={attachments.remainingSlots}
            disabled={isSaving}
            onAddFiles={attachments.addFiles}
            onAddExisting={attachments.addExistingDocuments}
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
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isSaving}
            onClick={onCancel}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!canSave}
            onClick={handleSave}
            aria-keyshortcuts="Meta+Enter Control+Enter"
            className="duration-[160ms] ease-out active:scale-[0.96]"
          >
            {isSaving ? <Spinner /> : null}
            {isSaving ? "Salvando..." : "Salvar"}
            {isSaving ? null : (
              <ShortcutKbd keys={["mod", "enter"]} data-icon="inline-end" />
            )}
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}

export function CustomerHistoryEntryItem({
  customerId,
  entry,
  canUpdate,
  canDelete,
  bounds,
  onUpdate,
  onDelete,
  motion,
}: CustomerHistoryEntryItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const showActions = canUpdate || canDelete

  async function handleSave(input: {
    description: string
    occurredOn: string
    uploads: Array<{ key: string; originalName: string }>
    documentIds: string[]
  }) {
    setIsSaving(true)

    try {
      await onUpdate({
        id: entry.id,
        ...input,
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
    // The padding sits on the item so it collapses with the entry.
    <RowCollapse
      as="li"
      rowId={entry.id}
      motion={motion}
      className="group/history-entry relative py-2.5 pr-3 pl-4"
    >
      <div className="flex gap-3">
        <Avatar size="sm" className="relative z-10 mt-0.5 ring-4 ring-card">
          <AvatarImage
            src={entry.author.image ?? undefined}
            alt={entry.author.name}
          />
          <AvatarFallback>{getInitials(entry.author.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="flex min-w-0 items-baseline gap-2 text-sm">
              <span className="truncate font-medium">{entry.author.name}</span>
              {formatWrittenAt(entry.createdAt) ? (
                <span
                  className="shrink-0 text-xs text-muted-foreground tabular-nums"
                  title="Hora do registro"
                >
                  {formatWrittenAt(entry.createdAt)}
                </span>
              ) : null}
            </p>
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
                      <HugeiconsIcon
                        icon={MoreHorizontalCircle01Icon}
                        strokeWidth={2}
                      />
                    </Button>
                  }
                />
                <DropdownMenuContent align="end">
                  <DropdownMenuGroup>
                    {canUpdate ? (
                      <DropdownMenuItem onClick={() => setIsEditing(true)}>
                        <HugeiconsIcon icon={EditIcon} strokeWidth={2} />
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
                        <HugeiconsIcon icon={DeleteIcon} strokeWidth={2} />
                        Excluir
                      </DropdownMenuItem>
                    </>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
          {isEditing ? (
            <HistoryEntryEditor
              customerId={customerId}
              entry={entry}
              bounds={bounds}
              isSaving={isSaving}
              onSave={handleSave}
              onCancel={() => setIsEditing(false)}
            />
          ) : (
            <>
              <p className="mt-0.5 max-w-[65ch] rounded-lg rounded-tl-sm bg-muted/50 px-3 py-2 text-sm/relaxed text-pretty whitespace-pre-wrap text-foreground/90 transition-colors duration-150 ease-out [@media(hover:hover)]:group-hover/history-entry:bg-muted/80">
                {entry.description}
              </p>
              <HistoryAttachmentChips
                customerId={customerId}
                attachments={entry.attachments}
                canUpdate={canUpdate}
                canDelete={canDelete}
              />
            </>
          )}
        </div>
      </div>
      <CustomAlertDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Excluir registro?"
        description="Essa ação remove este registro do histórico de forma permanente. Os arquivos anexados continuam na aba Documentos."
        confirmLabel="Excluir registro"
        isPending={isDeleting}
        pendingLabel="Excluindo..."
        onConfirm={() => {
          void handleDelete()
        }}
      />
    </RowCollapse>
  )
}

"use client"

import { useCallback, useRef, useState, type KeyboardEvent } from "react"
import { toast } from "sonner"

import { useHistoryComposerAttachments } from "@/hooks/use-history-composer-attachments"
import { useHotkey } from "@/hooks/use-hotkey"
import type { HistoryDateBounds } from "@/lib/customers/history"
import { formatOdontogramTarget, type ToothSurface } from "@/lib/odontogram"
import { toDateValue } from "@/lib/formatters"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { DatePickerInput } from "@/components/ui/date-picker-input"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"

import { HistoryAttachmentMenu } from "./history-attachment-menu"
import { HistoryComposerAttachments } from "./history-composer-attachments"

type CustomerHistoryComposerProps = {
  customerId: string
  bounds: HistoryDateBounds
  onCreate: (input: {
    description: string
    occurredOn: string
    uploads: Array<{ key: string; originalName: string }>
    documentIds: string[]
    toothFdi?: string
    toothSurfaces?: ToothSurface[]
  }) => Promise<unknown>
  isSubmitting: boolean
  toothFdi?: string
  toothSurfaces?: ToothSurface[]
  placeholder?: string
}

export function CustomerHistoryComposer({
  customerId,
  bounds,
  onCreate,
  isSubmitting,
  toothFdi,
  toothSurfaces = [],
  placeholder = "O que aconteceu com este cliente?",
}: CustomerHistoryComposerProps) {
  const { today, startMonth, endMonth } = bounds
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [description, setDescription] = useState("")
  const [occurredOn, setOccurredOn] = useState(() => toDateValue(today))
  const attachments = useHistoryComposerAttachments({
    customerId,
    disabled: isSubmitting,
  })

  const trimmed = description.trim()
  const canSubmit =
    trimmed.length > 0 &&
    occurredOn.length > 0 &&
    !isSubmitting &&
    attachments.attachmentsReady

  async function handleSubmit() {
    if (!canSubmit) return

    try {
      await onCreate({
        description: trimmed,
        occurredOn,
        uploads: attachments.payload.uploads,
        documentIds: attachments.payload.documentIds,
        ...(toothFdi ? { toothFdi, toothSurfaces } : {}),
      })
      setDescription("")
      setOccurredOn(toDateValue(today))
      attachments.clearAfterSubmit()
      toast.success("Registro adicionado")
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível adicionar o registro"
      )
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || (!event.metaKey && !event.ctrlKey)) return

    event.preventDefault()
    void handleSubmit()
  }

  const focusComposer = useCallback(() => {
    textareaRef.current?.focus()
  }, [])

  useHotkey({
    key: "n",
    handler: focusComposer,
    enabled: !isSubmitting,
  })

  return (
    <Card className="gap-0 py-0">
      <CardContent className="flex flex-col gap-2 px-4 pt-3 pb-2">
        {toothFdi ? (
          <p className="text-xs text-muted-foreground">
            {formatOdontogramTarget(toothFdi, toothSurfaces)}
          </p>
        ) : null}
        <HistoryComposerAttachments
          items={attachments.items}
          disabled={isSubmitting}
          onRemoveExisting={attachments.removeExisting}
          onDismissUpload={attachments.dismissUpload}
          onRetryUpload={attachments.retryUpload}
        />
        <Textarea
          ref={textareaRef}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          maxLength={2000}
          disabled={isSubmitting}
          className="min-h-[72px] resize-none border-0 bg-transparent p-0 shadow-none focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent"
        />
      </CardContent>
      <CardFooter className="flex flex-wrap items-center justify-between gap-2 px-4 pt-1 pb-3">
        <div className="flex items-center gap-2">
          <HistoryAttachmentMenu
            customerId={customerId}
            attachedIds={attachments.existing.map((document) => document.id)}
            remainingSlots={attachments.remainingSlots}
            disabled={isSubmitting}
            onAddFiles={attachments.addFiles}
            onAddExisting={attachments.addExistingDocuments}
          />
          <DatePickerInput
            value={occurredOn}
            onChange={setOccurredOn}
            toDate={today}
            startMonth={startMonth}
            endMonth={endMonth}
            disabled={isSubmitting}
            aria-label="Data do fato"
            className="w-[10.5rem]"
          />
        </div>
        <Button
          type="button"
          disabled={!canSubmit}
          onClick={() => void handleSubmit()}
          aria-label="Adicionar ao histórico"
          aria-keyshortcuts="Meta+Enter Control+Enter"
          className="duration-[160ms] ease-out active:scale-[0.97]"
        >
          {isSubmitting ? <Spinner /> : null}
          {isSubmitting ? (
            "Adicionando..."
          ) : (
            <>
              <span className="sm:hidden">Adicionar</span>
              <span className="hidden sm:inline">Adicionar ao histórico</span>
              <ShortcutKbd keys={["mod", "enter"]} data-icon="inline-end" />
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  )
}

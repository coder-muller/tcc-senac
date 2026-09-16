"use client"

import {
  useCallback,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from "react"
import { toast } from "sonner"

import { useHistoryComposerAttachments } from "@/hooks/use-history-composer-attachments"
import { useHotkey } from "@/hooks/use-hotkey"
import type { HistoryDateBounds } from "@/lib/customers/history"
import { toDateValue } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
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
  }) => Promise<unknown>
  isSubmitting: boolean
}

/**
 * A single line until it is needed. Focus grows the textarea and slides the
 * footer in; leaving with nothing typed folds it back. Overlays that render
 * outside the card (the calendar, the attachment menu and picker) count as
 * "inside" so the composer holds while they are open.
 */
export function CustomerHistoryComposer({
  customerId,
  bounds,
  onCreate,
  isSubmitting,
}: CustomerHistoryComposerProps) {
  const { today, startMonth, endMonth } = bounds
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [description, setDescription] = useState("")
  const [occurredOn, setOccurredOn] = useState(() => toDateValue(today))
  const [isFocused, setIsFocused] = useState(false)
  const [isAttachmentOpen, setIsAttachmentOpen] = useState(false)
  const [isCalendarOpen, setIsCalendarOpen] = useState(false)
  const attachments = useHistoryComposerAttachments({
    customerId,
    disabled: isSubmitting,
  })

  const trimmed = description.trim()
  const hasDraft = trimmed.length > 0 || attachments.items.length > 0
  const isExpanded =
    isFocused || isAttachmentOpen || isCalendarOpen || hasDraft || isSubmitting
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
      })
      setDescription("")
      setOccurredOn(toDateValue(today))
      attachments.clearAfterSubmit()
      toast.success("Registro adicionado")
      textareaRef.current?.focus()
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível adicionar o registro"
      )
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape" && !hasDraft) {
      event.preventDefault()
      event.currentTarget.blur()
      return
    }

    if (event.key !== "Enter" || (!event.metaKey && !event.ctrlKey)) return

    event.preventDefault()
    void handleSubmit()
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
    setIsFocused(false)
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
    <div
      data-expanded={isExpanded}
      className={cn(
        "group/composer relative flex flex-col rounded-xl bg-card shadow-xs ring-1 ring-foreground/10 transition-shadow duration-200 ease-(--ease-out-strong) dark:ring-input",
        "has-focus-visible:ring-2 has-focus-visible:ring-ring/60",
        isExpanded && "shadow-sm"
      )}
      onFocus={() => setIsFocused(true)}
      onBlur={handleBlur}
    >
      <div className="flex flex-col gap-2 px-4 pt-3 pb-2">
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
          placeholder="O que aconteceu com este cliente?"
          aria-label="O que aconteceu com este cliente?"
          aria-keyshortcuts="n"
          maxLength={2000}
          disabled={isSubmitting}
          rows={1}
          className={cn(
            // The growth is the animation: min-height eases from one line to
            // three while the placeholder stays put.
            "resize-none border-0 bg-transparent p-0 pr-10 shadow-none transition-[min-height] duration-200 ease-(--ease-out-strong) focus-visible:border-transparent focus-visible:ring-0 motion-reduce:transition-none dark:bg-transparent",
            isExpanded ? "min-h-[4.5rem] pr-0" : "min-h-6"
          )}
        />
      </div>

      {/* Sits on the first line: same top padding as the textarea, same
          height as its single collapsed row, content centered in it. */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-3 right-4 flex h-6 items-center transition-opacity duration-150 ease-out",
          isExpanded ? "opacity-0" : "opacity-100"
        )}
      >
        <ShortcutKbd keys={["n"]} grouped={false} />
      </span>

      {/* Height comes from the grid track so nothing below jumps; the footer
          itself fades and slides the last 4px. */}
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-200 ease-(--ease-out-strong) motion-reduce:transition-none",
          isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            inert={isExpanded ? undefined : true}
            className={cn(
              "flex flex-wrap items-center justify-between gap-2 px-4 pt-1 pb-3 transition-[opacity,translate] duration-200 ease-(--ease-out-strong) motion-reduce:transition-opacity",
              isExpanded
                ? "translate-y-0 opacity-100 delay-[40ms]"
                : "-translate-y-1 opacity-0"
            )}
          >
            <div className="flex items-center gap-2">
              <HistoryAttachmentMenu
                customerId={customerId}
                attachedIds={attachments.existing.map(
                  (document) => document.id
                )}
                remainingSlots={attachments.remainingSlots}
                disabled={isSubmitting}
                onAddFiles={attachments.addFiles}
                onAddExisting={attachments.addExistingDocuments}
                onOpenChange={setIsAttachmentOpen}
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
                onOpenChange={setIsCalendarOpen}
              />
            </div>
            <Button
              type="button"
              size="sm"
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
                  Adicionar
                  <ShortcutKbd keys={["mod", "enter"]} data-icon="inline-end" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

"use client"

import {
  useCallback,
  useRef,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Upload04Icon } from "@hugeicons/core-free-icons"

import { useHotkey } from "@/hooks/use-hotkey"
import { DOCUMENT_ACCEPT } from "@/lib/customers/documents"
import { cn } from "@/lib/utils"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"

type CustomerDocumentsDropzoneProps = {
  disabled?: boolean
  isDragging: boolean
  onDraggingChange: (dragging: boolean) => void
  onFiles: (files: File[]) => void
  /**
   * With no documents the dropzone is the empty state and takes the card;
   * once there are some it folds into one line above the table.
   */
  variant?: "empty" | "compact"
}

export function CustomerDocumentsDropzone({
  disabled = false,
  isDragging,
  onDraggingChange,
  onFiles,
  variant = "empty",
}: CustomerDocumentsDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const openPicker = useCallback(() => {
    if (disabled) return
    inputRef.current?.click()
  }, [disabled])

  useHotkey({
    key: "u",
    handler: openPicker,
    enabled: !disabled,
  })

  function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return
    onFiles(Array.from(fileList))
  }

  function onDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    if (disabled) return
    onDraggingChange(true)
  }

  function onDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    if (event.currentTarget.contains(event.relatedTarget as Node)) return
    onDraggingChange(false)
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    onDraggingChange(false)
    if (disabled) return
    handleFiles(event.dataTransfer.files)
  }

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    handleFiles(event.target.files)
    event.target.value = ""
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return
    if (event.key !== "Enter" && event.key !== " ") return
    event.preventDefault()
    openPicker()
  }

  const isCompact = variant === "compact"

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      aria-label="Enviar arquivos"
      aria-keyshortcuts="u"
      className={cn(
        "flex cursor-pointer items-center justify-center rounded-xl border border-dashed text-center transition-[border-color,background-color,transform] duration-150 ease-out outline-none",
        "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        "active:scale-[0.995]",
        isCompact ? "min-h-11 gap-2.5 px-4 py-2" : "flex-col gap-3 px-6 py-12",
        isDragging
          ? "border-foreground bg-muted/60"
          : "border-border hover:border-foreground/40 hover:bg-muted/30",
        disabled && "pointer-events-none opacity-50"
      )}
      onClick={openPicker}
      onKeyDown={onKeyDown}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <input
        ref={inputRef}
        type="file"
        className="sr-only"
        multiple
        accept={DOCUMENT_ACCEPT}
        disabled={disabled}
        onChange={onChange}
      />
      {isCompact ? (
        <>
          <HugeiconsIcon
            icon={Upload04Icon}
            strokeWidth={2}
            className="size-4 text-muted-foreground"
            aria-hidden
          />
          <p className="inline-flex flex-wrap items-center justify-center gap-x-1.5 text-sm">
            <span className="font-medium">Solte arquivos aqui</span>
            <span className="text-muted-foreground">
              ou escolha no computador
            </span>
            <ShortcutKbd keys={["u"]} grouped={false} />
          </p>
        </>
      ) : (
        <>
          <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <HugeiconsIcon
              icon={Upload04Icon}
              strokeWidth={2}
              className="size-4"
              aria-hidden
            />
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-base font-medium">Nenhum documento ainda</p>
            <p className="inline-flex flex-wrap items-center justify-center gap-x-1.5 text-sm text-muted-foreground">
              Solte arquivos aqui ou escolha no computador
              <ShortcutKbd keys={["u"]} grouped={false} />
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              JPEG, PNG, WebP, HEIC ou PDF · até 50 MB · 10 por vez
            </p>
          </div>
        </>
      )}
    </div>
  )
}

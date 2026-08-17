"use client"

import {
  useCallback,
  useRef,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react"
import { UploadIcon } from "lucide-react"

import { useHotkey } from "@/hooks/use-hotkey"
import { DOCUMENT_ACCEPT } from "@/lib/customers/documents"
import { cn } from "@/lib/utils"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"

type CustomerDocumentsDropzoneProps = {
  disabled?: boolean
  isDragging: boolean
  onDraggingChange: (dragging: boolean) => void
  onFiles: (files: File[]) => void
}

export function CustomerDocumentsDropzone({
  disabled = false,
  isDragging,
  onDraggingChange,
  onFiles,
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

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      aria-label="Enviar arquivos"
      aria-keyshortcuts="u"
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center transition-[border-color,background-color,transform] duration-150 ease-out outline-none",
        "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        "active:scale-[0.99]",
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
      <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <UploadIcon className="size-4" aria-hidden />
      </span>
      <div className="flex flex-col gap-1">
        <p className="inline-flex items-center justify-center gap-2 text-sm font-medium">
          Solte arquivos aqui ou escolha arquivos
          <ShortcutKbd keys={["u"]} />
        </p>
        <p className="text-xs text-muted-foreground">
          Tamanho máximo: 50 MB · Até 10 arquivos
        </p>
      </div>
    </div>
  )
}

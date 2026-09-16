"use client"

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react"

import { MAX_LABEL_LENGTH } from "@/lib/storage/upload-policy"
import { cn } from "@/lib/utils"
import type { CustomerDocumentListItem } from "@/server/documents/document-schema"

const LABEL_CLICK_DELAY_MS = 250

/** The name of a document: a click opens it, a double click renames it. */
export function DocumentLabel({
  document,
  canUpdate,
  isEditing,
  onOpen,
  onStartEdit,
  onCancelEdit,
  onSave,
}: {
  document: CustomerDocumentListItem
  canUpdate: boolean
  isEditing: boolean
  onOpen: (document: CustomerDocumentListItem) => void
  onStartEdit: () => void
  onCancelEdit: () => void
  onSave: (label: string) => Promise<void>
}) {
  const [value, setValue] = useState(document.label)
  const [isSaving, setIsSaving] = useState(false)
  const openTimeoutRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (openTimeoutRef.current != null) {
        window.clearTimeout(openTimeoutRef.current)
      }
    }
  }, [])

  function clearPendingOpen() {
    if (openTimeoutRef.current == null) return
    window.clearTimeout(openTimeoutRef.current)
    openTimeoutRef.current = null
  }

  function handleLabelClick(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()

    if (!canUpdate) {
      onOpen(document)
      return
    }

    clearPendingOpen()
    openTimeoutRef.current = window.setTimeout(() => {
      openTimeoutRef.current = null
      onOpen(document)
    }, LABEL_CLICK_DELAY_MS)
  }

  function handleLabelDoubleClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault()
    event.stopPropagation()
    if (!canUpdate) return
    clearPendingOpen()
    onStartEdit()
  }

  async function commit() {
    if (isSaving) return

    const next = value.trim()

    if (!next || next === document.label) {
      onCancelEdit()
      return
    }

    setIsSaving(true)
    try {
      await onSave(next)
    } catch {
      // Keep the typed value so the user can retry.
    } finally {
      setIsSaving(false)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      setValue(document.label)
      onCancelEdit()
      return
    }

    if (event.key === "Enter") {
      event.preventDefault()
      void commit()
    }
  }

  if (isEditing) {
    return (
      <input
        autoFocus
        value={value}
        maxLength={MAX_LABEL_LENGTH}
        disabled={isSaving}
        aria-label="Nome do documento"
        className="h-7 w-full rounded-md border border-input bg-transparent px-1.5 text-sm font-medium outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        onClick={(event) => event.stopPropagation()}
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          void commit()
        }}
      />
    )
  }

  return (
    <button
      type="button"
      className={cn(
        "truncate text-left text-sm font-medium outline-none focus-visible:underline focus-visible:underline-offset-2",
        canUpdate && "select-none"
      )}
      onClick={handleLabelClick}
      onDoubleClick={handleLabelDoubleClick}
    >
      {document.label}
    </button>
  )
}

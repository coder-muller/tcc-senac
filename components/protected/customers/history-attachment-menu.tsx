"use client"

import { useRef, useState } from "react"

import { DOCUMENT_ACCEPT } from "@/lib/customers/documents"
import type { CustomerDocumentListItem } from "@/server/documents/document-schema"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import { HistoryDocumentPicker } from "./history-document-picker"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  FolderOpenIcon,
  AttachmentIcon,
  Upload04Icon,
} from "@hugeicons/core-free-icons"

type HistoryAttachmentMenuProps = {
  customerId: string
  currentHistoryId?: string | null
  attachedIds: string[]
  remainingSlots: number
  disabled?: boolean
  onAddFiles: (files: FileList) => void
  onAddExisting: (documents: CustomerDocumentListItem[]) => void
  /** Fires whenever the menu or the picker, both rendered outside, opens. */
  onOpenChange?: (open: boolean) => void
}

export function HistoryAttachmentMenu({
  customerId,
  currentHistoryId,
  attachedIds,
  remainingSlots,
  disabled,
  onAddFiles,
  onAddExisting,
  onOpenChange,
}: HistoryAttachmentMenuProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  // Choosing a document opens the picker and closes the menu in the same
  // tick, so the combined state is read from refs, not from the render.
  const openRef = useRef({ menu: false, picker: false })

  function report() {
    onOpenChange?.(openRef.current.menu || openRef.current.picker)
  }

  function updateMenuOpen(next: boolean) {
    openRef.current.menu = next
    setMenuOpen(next)
    report()
  }

  function updatePickerOpen(next: boolean) {
    openRef.current.picker = next
    setPickerOpen(next)
    report()
  }
  const canAdd = remainingSlots > 0 && !disabled

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={DOCUMENT_ACCEPT}
        multiple
        hidden
        onChange={(event) => {
          const files = event.target.files
          if (files && files.length > 0) onAddFiles(files)
          event.target.value = ""
        }}
      />
      <DropdownMenu open={menuOpen} onOpenChange={updateMenuOpen}>
        <DropdownMenuTrigger
          disabled={disabled}
          render={
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Anexar arquivo"
              className="duration-[160ms] ease-out active:scale-[0.96]"
            />
          }
        >
          <HugeiconsIcon
            icon={AttachmentIcon}
            strokeWidth={2}
            className="text-muted-foreground"
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuGroup>
            <DropdownMenuItem
              disabled={!canAdd}
              onClick={() => inputRef.current?.click()}
            >
              <HugeiconsIcon icon={Upload04Icon} strokeWidth={2} />
              Enviar arquivo
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!canAdd}
              onClick={() => updatePickerOpen(true)}
            >
              <HugeiconsIcon icon={FolderOpenIcon} strokeWidth={2} />
              Escolher documento
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <HistoryDocumentPicker
        customerId={customerId}
        open={pickerOpen}
        onOpenChange={updatePickerOpen}
        currentHistoryId={currentHistoryId}
        attachedIds={attachedIds}
        remainingSlots={remainingSlots}
        onConfirm={onAddExisting}
      />
    </>
  )
}

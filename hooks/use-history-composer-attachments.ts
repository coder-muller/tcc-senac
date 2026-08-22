"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { resolveFileContentType } from "@/lib/customers/documents"
import { putFile, isAbortError } from "@/lib/storage/put-file"
import {
  isBrowserPreviewableImage,
  MAX_FILE_SIZE_BYTES,
  MAX_FILES_PER_DROP,
} from "@/lib/storage/upload-policy"
import { createUploadUrl } from "@/server/documents/create-upload-url"
import type { HistoryAttachment } from "@/server/customers/customer-history-schema"
import type { CustomerDocumentListItem } from "@/server/documents/document-schema"

export type PendingHistoryUpload = {
  id: string
  file: File
  contentType: string
  key?: string
  progress: number
  state: "uploading" | "done" | "error"
  error?: string
  previewUrl: string | null
}

export type DraftHistoryAttachment =
  | { kind: "existing"; document: HistoryAttachment }
  | { kind: "pending"; upload: PendingHistoryUpload }

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function previewForFile(file: File, contentType: string) {
  if (isBrowserPreviewableImage(contentType)) {
    return URL.createObjectURL(file)
  }

  return null
}

function toHistoryAttachment(
  document: CustomerDocumentListItem | HistoryAttachment
): HistoryAttachment {
  return {
    id: document.id,
    label: document.label,
    originalName: document.originalName,
    contentType: document.contentType,
  }
}

export function useHistoryComposerAttachments(input: {
  customerId: string
  initialAttachments?: HistoryAttachment[]
  disabled?: boolean
}) {
  const { customerId, initialAttachments = [], disabled } = input
  const [existing, setExisting] =
    useState<HistoryAttachment[]>(initialAttachments)
  const [uploads, setUploads] = useState<PendingHistoryUpload[]>([])
  const uploadsRef = useRef<PendingHistoryUpload[]>([])
  const abortByIdRef = useRef(new Map<string, AbortController>())

  const replaceUploads = useCallback(
    (updater: (current: PendingHistoryUpload[]) => PendingHistoryUpload[]) => {
      const next = updater(uploadsRef.current)
      uploadsRef.current = next
      setUploads(next)
    },
    []
  )

  useEffect(() => {
    const abortById = abortByIdRef
    const pendingUploads = uploadsRef

    return () => {
      for (const controller of abortById.current.values()) {
        controller.abort()
      }
      abortById.current.clear()
      for (const upload of pendingUploads.current) {
        if (upload.previewUrl) URL.revokeObjectURL(upload.previewUrl)
      }
    }
  }, [])

  const usedSlots = existing.length + uploads.length
  const remainingSlots = Math.max(0, MAX_FILES_PER_DROP - usedSlots)
  const isUploading = uploads.some((upload) => upload.state === "uploading")
  const hasUploadError = uploads.some((upload) => upload.state === "error")
  const attachmentsReady =
    !isUploading && !hasUploadError && uploads.every((upload) => upload.key)

  const items: DraftHistoryAttachment[] = [
    ...existing.map((document) => ({ kind: "existing" as const, document })),
    ...uploads.map((upload) => ({ kind: "pending" as const, upload })),
  ]

  function updateUpload(id: string, patch: Partial<PendingHistoryUpload>) {
    replaceUploads((current) =>
      current.map((upload) =>
        upload.id === id ? { ...upload, ...patch } : upload
      )
    )
  }

  function dismissUpload(id: string) {
    abortByIdRef.current.get(id)?.abort()
    abortByIdRef.current.delete(id)
    replaceUploads((current) => {
      const upload = current.find((item) => item.id === id)
      if (upload?.previewUrl) URL.revokeObjectURL(upload.previewUrl)
      return current.filter((item) => item.id !== id)
    })
  }

  async function startUpload(upload: PendingHistoryUpload) {
    const controller = new AbortController()
    abortByIdRef.current.get(upload.id)?.abort()
    abortByIdRef.current.set(upload.id, controller)

    updateUpload(upload.id, {
      state: "uploading",
      progress: 0,
      error: undefined,
    })

    try {
      const response = await createUploadUrl({
        customerId,
        contentType: upload.contentType,
        size: upload.file.size,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      if (controller.signal.aborted) return

      await putFile(
        response.data.url,
        upload.file,
        upload.contentType,
        (progress) => {
          updateUpload(upload.id, { progress })
        },
        controller.signal
      )

      if (controller.signal.aborted) return

      abortByIdRef.current.delete(upload.id)
      updateUpload(upload.id, {
        state: "done",
        progress: 100,
        key: response.data.key,
      })
    } catch (uploadError) {
      if (controller.signal.aborted || isAbortError(uploadError)) {
        return
      }

      updateUpload(upload.id, {
        state: "error",
        error: getErrorMessage(
          uploadError,
          "Não foi possível enviar o arquivo. Tente novamente."
        ),
      })
    } finally {
      if (abortByIdRef.current.get(upload.id) === controller) {
        abortByIdRef.current.delete(upload.id)
      }
    }
  }

  function addFiles(fileList: FileList | File[]) {
    if (disabled) return

    const files = Array.from(fileList)
    if (files.length === 0) return

    if (remainingSlots <= 0) {
      toast.error(`No máximo ${MAX_FILES_PER_DROP} anexos por registro`)
      return
    }

    const accepted: PendingHistoryUpload[] = []

    for (const file of files) {
      if (accepted.length >= remainingSlots) {
        toast.error(`No máximo ${MAX_FILES_PER_DROP} anexos por registro`)
        break
      }

      const contentType = resolveFileContentType(file)

      if (!contentType) {
        toast.error(`${file.name}: tipo não permitido`)
        continue
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        toast.error(`${file.name}: arquivo maior que 50 MB`)
        continue
      }

      accepted.push({
        id: crypto.randomUUID(),
        file,
        contentType,
        progress: 0,
        state: "uploading",
        previewUrl: previewForFile(file, contentType),
      })
    }

    if (accepted.length === 0) return

    replaceUploads((current) => [...current, ...accepted])
    for (const upload of accepted) {
      void startUpload(upload)
    }
  }

  function addExistingDocuments(documents: Array<CustomerDocumentListItem>) {
    if (disabled) return

    setExisting((current) => {
      const remaining =
        MAX_FILES_PER_DROP - current.length - uploadsRef.current.length
      const next = [...current]
      let skipped = 0

      for (const document of documents) {
        if (next.some((item) => item.id === document.id)) continue
        if (next.length - current.length >= remaining) {
          skipped += 1
          continue
        }
        next.push(toHistoryAttachment(document))
      }

      if (skipped > 0) {
        toast.error(`No máximo ${MAX_FILES_PER_DROP} anexos por registro`)
      }

      return next
    })
  }

  function removeExisting(id: string) {
    setExisting((current) => current.filter((item) => item.id !== id))
  }

  function reset() {
    for (const controller of abortByIdRef.current.values()) {
      controller.abort()
    }
    abortByIdRef.current.clear()
    for (const upload of uploadsRef.current) {
      if (upload.previewUrl) URL.revokeObjectURL(upload.previewUrl)
    }
    uploadsRef.current = []
    setUploads([])
    setExisting(initialAttachments)
  }

  function clearAfterSubmit() {
    for (const controller of abortByIdRef.current.values()) {
      controller.abort()
    }
    abortByIdRef.current.clear()
    for (const upload of uploadsRef.current) {
      if (upload.previewUrl) URL.revokeObjectURL(upload.previewUrl)
    }
    uploadsRef.current = []
    setUploads([])
    setExisting([])
  }

  return {
    items,
    existing,
    uploads,
    remainingSlots,
    isUploading,
    hasUploadError,
    attachmentsReady,
    addFiles,
    addExistingDocuments,
    removeExisting,
    dismissUpload,
    retryUpload: (id: string) => {
      const upload = uploadsRef.current.find((item) => item.id === id)
      if (upload) void startUpload(upload)
    },
    payload: {
      documentIds: existing.map((document) => document.id),
      uploads: uploads.flatMap((upload) =>
        upload.key ? [{ key: upload.key, originalName: upload.file.name }] : []
      ),
    },
    reset,
    clearAfterSubmit,
  }
}

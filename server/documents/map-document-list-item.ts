import { createPresignedGetUrl } from "@/lib/storage/objects"
import {
  isBrowserPreviewableImage,
  PRESIGNED_PREVIEW_EXPIRES_IN,
} from "@/lib/storage/upload-policy"

import type { CustomerDocumentListItem } from "./document-schema"

export async function toDocumentListItem(row: {
  id: string
  customerId: string
  historyId?: string | null
  label: string
  originalName: string
  contentType: string
  sizeBytes: number
  createdAt: Date
  updatedAt: Date
  storageKey: string
}): Promise<CustomerDocumentListItem> {
  const { storageKey, historyId, ...item } = row
  const mapped = { ...item, historyId: historyId ?? null }

  if (!isBrowserPreviewableImage(mapped.contentType)) {
    return { ...mapped, previewUrl: null }
  }

  try {
    const previewUrl = await createPresignedGetUrl({
      key: storageKey,
      disposition: "inline",
      filename: mapped.originalName,
      contentType: mapped.contentType,
      expiresIn: PRESIGNED_PREVIEW_EXPIRES_IN,
    })

    return { ...mapped, previewUrl }
  } catch {
    return { ...mapped, previewUrl: null }
  }
}

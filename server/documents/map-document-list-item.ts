import { createPresignedGetUrl } from "@/lib/storage/objects"
import {
  isBrowserPreviewableImage,
  PRESIGNED_PREVIEW_EXPIRES_IN,
} from "@/lib/storage/upload-policy"

import type { CustomerDocumentListItem } from "./document-schema"

export async function toDocumentListItem(row: {
  id: string
  customerId: string
  label: string
  originalName: string
  contentType: string
  sizeBytes: number
  createdAt: Date
  updatedAt: Date
  storageKey: string
}): Promise<CustomerDocumentListItem> {
  const { storageKey, ...item } = row

  if (!isBrowserPreviewableImage(item.contentType)) {
    return { ...item, previewUrl: null }
  }

  try {
    const previewUrl = await createPresignedGetUrl({
      key: storageKey,
      disposition: "inline",
      filename: item.originalName,
      contentType: item.contentType,
      expiresIn: PRESIGNED_PREVIEW_EXPIRES_IN,
    })

    return { ...item, previewUrl }
  } catch {
    return { ...item, previewUrl: null }
  }
}

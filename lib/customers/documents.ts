import { createElement } from "react"
import {
  FileIcon,
  FileImageIcon,
  FileTextIcon,
  type LucideIcon,
} from "lucide-react"

import {
  CONTENT_TYPE_LABEL,
  contentTypeForExtension,
  isAllowedContentType,
} from "@/lib/storage/upload-policy"

export const DOCUMENT_ACCEPT = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/pdf",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".heic",
  ".heif",
  ".pdf",
].join(",")

export function resolveFileContentType(file: File) {
  if (isAllowedContentType(file.type)) {
    return file.type
  }

  const extension = file.name.split(".").pop()

  if (!extension) {
    return null
  }

  return contentTypeForExtension(extension)
}

export function documentTypeLabel(contentType: string) {
  if (isAllowedContentType(contentType)) {
    return CONTENT_TYPE_LABEL[contentType]
  }

  return contentType.split("/").pop()?.toUpperCase() || "Arquivo"
}

export function documentTypeIcon(contentType: string): LucideIcon {
  if (contentType === "application/pdf") {
    return FileTextIcon
  }

  if (contentType.startsWith("image/")) {
    return FileImageIcon
  }

  return FileIcon
}

export function DocumentTypeGlyph({
  contentType,
  className,
}: {
  contentType: string
  className?: string
}) {
  return createElement(documentTypeIcon(contentType), {
    className,
    "aria-hidden": true,
  })
}

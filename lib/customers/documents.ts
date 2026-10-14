import { createElement } from "react"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { File01Icon, File02Icon, Image01Icon } from "@hugeicons/core-free-icons"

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

export function documentTypeIcon(contentType: string): IconSvgElement {
  if (contentType === "application/pdf") {
    return File02Icon
  }

  if (contentType.startsWith("image/")) {
    return Image01Icon
  }

  return File01Icon
}

export function DocumentTypeGlyph({
  contentType,
  className,
}: {
  contentType: string
  className?: string
}) {
  return createElement(HugeiconsIcon, {
    icon: documentTypeIcon(contentType),
    strokeWidth: 2,
    className,
    "aria-hidden": true,
  })
}

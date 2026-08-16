export const ALLOWED_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/pdf",
] as const

export type AllowedContentType = (typeof ALLOWED_CONTENT_TYPES)[number]

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024
export const MAX_FILES_PER_DROP = 10
export const PRESIGNED_PUT_EXPIRES_IN = 5 * 60
export const PRESIGNED_GET_EXPIRES_IN = 5 * 60
export const PRESIGNED_PREVIEW_EXPIRES_IN = 60 * 60

const BROWSER_PREVIEWABLE_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const

export const MAX_LABEL_LENGTH = 128
export const MAX_ORIGINAL_NAME_LENGTH = 255

const CONTENT_TYPE_EXTENSION: Record<AllowedContentType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "application/pdf": "pdf",
}

const EXTENSION_CONTENT_TYPE: Record<string, AllowedContentType> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
  pdf: "application/pdf",
}

export const CONTENT_TYPE_LABEL: Record<AllowedContentType, string> = {
  "image/jpeg": "JPEG",
  "image/png": "PNG",
  "image/webp": "WebP",
  "image/heic": "HEIC",
  "image/heif": "HEIF",
  "application/pdf": "PDF",
}

const TMP_KEY_PATTERN =
  /^tmp\/([a-zA-Z0-9_-]+)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(jpg|png|webp|heic|heif|pdf)$/

export function isAllowedContentType(
  contentType: string
): contentType is AllowedContentType {
  return ALLOWED_CONTENT_TYPES.includes(contentType as AllowedContentType)
}

export function isBrowserPreviewableImage(contentType: string) {
  return (BROWSER_PREVIEWABLE_CONTENT_TYPES as readonly string[]).includes(
    contentType
  )
}

export function validateUpload(
  contentType: string,
  size: number
): { error: string } | { contentType: AllowedContentType; size: number } {
  if (!isAllowedContentType(contentType)) {
    return { error: "Tipo não permitido. Envie JPEG, PNG, WebP, HEIC ou PDF." }
  }

  if (!Number.isInteger(size) || size <= 0) {
    return { error: "Tamanho de arquivo inválido." }
  }

  if (size > MAX_FILE_SIZE_BYTES) {
    return { error: "Arquivo maior que 50 MB." }
  }

  return { contentType, size }
}

export function extensionForContentType(contentType: AllowedContentType) {
  return CONTENT_TYPE_EXTENSION[contentType]
}

export function contentTypeForExtension(extension: string) {
  return EXTENSION_CONTENT_TYPE[extension.toLowerCase()] ?? null
}

export function buildTmpKey(
  organizationId: string,
  contentType: AllowedContentType
) {
  const id = crypto.randomUUID()
  const ext = extensionForContentType(contentType)
  return `tmp/${organizationId}/${id}.${ext}`
}

export function buildFinalKey(input: {
  organizationId: string
  customerId: string
  objectId: string
  extension: string
}) {
  return `orgs/${input.organizationId}/customers/${input.customerId}/${input.objectId}.${input.extension}`
}

export function parseTmpKey(key: string, organizationId: string) {
  const match = TMP_KEY_PATTERN.exec(key)

  if (!match) {
    return null
  }

  const [, keyOrganizationId, objectId, extension] = match

  if (keyOrganizationId !== organizationId) {
    return null
  }

  return { objectId, extension }
}

export function sanitizeOriginalName(name: string) {
  const base = name.replace(/[/\\]/g, "").trim()
  const clipped = base.slice(0, MAX_ORIGINAL_NAME_LENGTH)
  return clipped || "arquivo"
}

export function defaultLabelFromOriginalName(originalName: string) {
  const trimmed = originalName.trim()
  const withoutExtension = trimmed.replace(/\.[^.]+$/, "")
  const label = withoutExtension.trim() || trimmed
  return label.slice(0, MAX_LABEL_LENGTH)
}

function encodeRFC5987(value: string) {
  return encodeURIComponent(value).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`
  )
}

export function contentDispositionValue(
  disposition: "inline" | "attachment",
  filename: string
) {
  const safe = filename.replace(/[\r\n"]/g, "_")
  return `${disposition}; filename="${safe}"; filename*=UTF-8''${encodeRFC5987(filename)}`
}

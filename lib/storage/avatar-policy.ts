// Client-safe: no server imports, no env.

export const AVATAR_CONTENT_TYPES = ["image/webp", "image/jpeg"] as const
export type AvatarContentType = (typeof AVATAR_CONTENT_TYPES)[number]

export const AVATAR_MAX_BYTES = 1024 * 1024
export const AVATAR_SIZE_PX = 512

export type AvatarTarget = "user" | "organization"
export type AvatarKind = "users" | "orgs"
export type AvatarExtension = "webp" | "jpg"

/** One signing date per window keeps the redirect target (and its cache) stable. */
export const AVATAR_SIGNING_WINDOW_SECONDS = 6 * 24 * 60 * 60
/** R2 allows 7 days at most. */
export const AVATAR_URL_EXPIRES_IN_SECONDS = 7 * 24 * 60 * 60
/** Margin so a cached redirect never outlives the signature. */
export const AVATAR_REDIRECT_MARGIN_SECONDS = 60 * 60
export const AVATAR_OBJECT_CACHE_CONTROL =
  "private, max-age=31536000, immutable"

const AVATAR_URL_PREFIX = "/api/avatars"

const OWNER_ID = "[a-zA-Z0-9_-]+"
const OBJECT_ID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"
const AVATAR_URL_PATTERN = new RegExp(
  `^${AVATAR_URL_PREFIX}/(users|orgs)/(${OWNER_ID})/(${OBJECT_ID})\\.(webp|jpg)$`
)
const TMP_AVATAR_KEY_PATTERN = new RegExp(
  `^tmp/avatars/(users|orgs)/(${OWNER_ID})/(${OBJECT_ID})\\.(webp|jpg)$`
)

const EXTENSION_BY_CONTENT_TYPE: Record<AvatarContentType, AvatarExtension> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
}

const CONTENT_TYPE_BY_EXTENSION: Record<AvatarExtension, AvatarContentType> = {
  webp: "image/webp",
  jpg: "image/jpeg",
}

export type ParsedAvatar = {
  kind: AvatarKind
  ownerId: string
  objectId: string
  extension: AvatarExtension
}

export function avatarKindForTarget(target: AvatarTarget): AvatarKind {
  return target === "user" ? "users" : "orgs"
}

export function isAvatarContentType(
  contentType: string
): contentType is AvatarContentType {
  return AVATAR_CONTENT_TYPES.includes(contentType as AvatarContentType)
}

export function avatarExtensionForContentType(contentType: AvatarContentType) {
  return EXTENSION_BY_CONTENT_TYPE[contentType]
}

export function avatarContentTypeForExtension(extension: AvatarExtension) {
  return CONTENT_TYPE_BY_EXTENSION[extension]
}

/** Same-origin path stored in `users.image` / `organizations.logo`. */
export function buildAvatarUrl(avatar: ParsedAvatar) {
  return `${AVATAR_URL_PREFIX}/${avatar.kind}/${avatar.ownerId}/${avatar.objectId}.${avatar.extension}`
}

/** Null for anything that is not an avatar path of ours (Google, DiceBear...). */
export function parseAvatarUrl(
  value: string | null | undefined
): ParsedAvatar | null {
  const match = value ? AVATAR_URL_PATTERN.exec(value) : null

  if (!match) {
    return null
  }

  return {
    kind: match[1] as AvatarKind,
    ownerId: match[2],
    objectId: match[3],
    extension: match[4] as AvatarExtension,
  }
}

export function buildAvatarKey(avatar: ParsedAvatar) {
  return `avatars/${avatar.kind}/${avatar.ownerId}/${avatar.objectId}.${avatar.extension}`
}

export function buildAvatarTmpKey(input: {
  kind: AvatarKind
  ownerId: string
  contentType: AvatarContentType
}) {
  const extension = avatarExtensionForContentType(input.contentType)

  return `tmp/avatars/${input.kind}/${input.ownerId}/${crypto.randomUUID()}.${extension}`
}

/** Null unless the key is an avatar tmp key of exactly this owner. */
export function parseAvatarTmpKey(
  key: string,
  kind: AvatarKind,
  ownerId: string
): ParsedAvatar | null {
  const match = TMP_AVATAR_KEY_PATTERN.exec(key)

  if (!match || match[1] !== kind || match[2] !== ownerId) {
    return null
  }

  return {
    kind,
    ownerId,
    objectId: match[3],
    extension: match[4] as AvatarExtension,
  }
}

export function avatarKeyPrefix(kind: AvatarKind, ownerId: string) {
  return `avatars/${kind}/${ownerId}/`
}

/** Signing date of the current window and how long a redirect may be cached. */
export function avatarSigningWindow(now = Date.now()) {
  const windowMs = AVATAR_SIGNING_WINDOW_SECONDS * 1000
  const signingMs = Math.floor(now / windowMs) * windowMs
  const expiresMs = signingMs + AVATAR_URL_EXPIRES_IN_SECONDS * 1000
  const seconds = Math.floor(
    (expiresMs - now) / 1000 - AVATAR_REDIRECT_MARGIN_SECONDS
  )

  return { signingDate: new Date(signingMs), maxAge: Math.max(0, seconds) }
}

import { AVATAR_MAX_BYTES, AVATAR_SIZE_PX } from "@/lib/storage/avatar-policy"

/** Photos bigger than this are refused before anything is decoded. */
export const AVATAR_INPUT_MAX_BYTES = 20 * 1024 * 1024
export const AVATAR_ZOOM_MIN = 1
export const AVATAR_ZOOM_MAX = 3
/** What the file picker offers; HEIC only decodes where the browser can. */
export const AVATAR_INPUT_ACCEPT =
  "image/jpeg,image/png,image/webp,image/heic,image/heif"

const OPEN_ERROR =
  "Não foi possível abrir esta imagem. Envie JPEG, PNG ou WebP."

export class AvatarImageError extends Error {}

/** A decoded image kept alive while the crop dialog is open. */
export type AvatarSource = {
  image: HTMLImageElement
  /** Oriented size: phone photos are already upright. */
  width: number
  height: number
  /** Object URL the dialog previews; release it with `disposeAvatarSource`. */
  url: string
}

/**
 * The crop in stage units: the stage (the square the circle sits in) is 1x1,
 * the image is scaled to cover it, then multiplied by `zoom`. `x` and `y` move
 * the image's center away from the stage's center, also in stage units, so the
 * same state renders at any stage size, and at the 512px export.
 */
export type AvatarCrop = { zoom: number; x: number; y: number }

export const INITIAL_AVATAR_CROP: AvatarCrop = { zoom: 1, x: 0, y: 0 }

/** The image's size in stage units for a given zoom. */
export function getImageStageSize(
  source: Pick<AvatarSource, "width" | "height">,
  zoom: number
) {
  const scale = Math.max(1 / source.width, 1 / source.height) * zoom

  return { width: source.width * scale, height: source.height * scale }
}

/** Keeps the image covering the whole stage, so no empty corner shows. */
export function clampAvatarCrop(
  source: Pick<AvatarSource, "width" | "height">,
  crop: AvatarCrop
): AvatarCrop {
  const zoom = Math.min(AVATAR_ZOOM_MAX, Math.max(AVATAR_ZOOM_MIN, crop.zoom))
  const size = getImageStageSize(source, zoom)
  const maxX = (size.width - 1) / 2
  const maxY = (size.height - 1) / 2

  return {
    zoom,
    x: Math.min(maxX, Math.max(-maxX, crop.x)),
    y: Math.min(maxY, Math.max(-maxY, crop.y)),
  }
}

export async function loadAvatarSource(file: File): Promise<AvatarSource> {
  if (file.size > AVATAR_INPUT_MAX_BYTES) {
    throw new AvatarImageError(
      "A imagem é grande demais. Use uma de até 20 MB."
    )
  }

  if (file.type && !file.type.startsWith("image/")) {
    throw new AvatarImageError(OPEN_ERROR)
  }

  const url = URL.createObjectURL(file)
  const image = new Image()
  image.src = url

  try {
    await image.decode()
  } catch {
    URL.revokeObjectURL(url)
    throw new AvatarImageError(OPEN_ERROR)
  }

  if (!image.naturalWidth || !image.naturalHeight) {
    URL.revokeObjectURL(url)
    throw new AvatarImageError(OPEN_ERROR)
  }

  return {
    image,
    width: image.naturalWidth,
    height: image.naturalHeight,
    url,
  }
}

export function disposeAvatarSource(source: AvatarSource) {
  URL.revokeObjectURL(source.url)
}

function encode(
  source: AvatarSource,
  crop: AvatarCrop,
  type: "image/webp" | "image/jpeg",
  quality: number
) {
  const canvas = document.createElement("canvas")
  canvas.width = AVATAR_SIZE_PX
  canvas.height = AVATAR_SIZE_PX
  const context = canvas.getContext("2d")

  if (!context) {
    throw new AvatarImageError(OPEN_ERROR)
  }

  // JPEG has no alpha; a transparent PNG would turn black.
  if (type === "image/jpeg") {
    context.fillStyle = "#fff"
    context.fillRect(0, 0, AVATAR_SIZE_PX, AVATAR_SIZE_PX)
  }

  context.imageSmoothingQuality = "high"

  const size = getImageStageSize(source, crop.zoom)
  const width = size.width * AVATAR_SIZE_PX
  const height = size.height * AVATAR_SIZE_PX

  context.drawImage(
    source.image,
    (AVATAR_SIZE_PX - width) / 2 + crop.x * AVATAR_SIZE_PX,
    (AVATAR_SIZE_PX - height) / 2 + crop.y * AVATAR_SIZE_PX,
    width,
    height
  )

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, type, quality)
  })
}

/**
 * Renders the crop into a 512px square WebP (JPEG where the browser cannot
 * encode WebP). Re-encoding drops EXIF, GPS included, on purpose.
 */
export async function exportAvatarBlob(
  source: AvatarSource,
  rawCrop: AvatarCrop
): Promise<Blob> {
  const crop = clampAvatarCrop(source, rawCrop)
  let blob = await encode(source, crop, "image/webp", 0.85)
  let type: "image/webp" | "image/jpeg" = "image/webp"

  if (!blob || blob.type !== "image/webp") {
    type = "image/jpeg"
    blob = await encode(source, crop, type, 0.85)
  }

  if (blob && blob.size > AVATAR_MAX_BYTES) {
    blob = (await encode(source, crop, type, 0.6)) ?? blob
  }

  if (!blob || blob.size > AVATAR_MAX_BYTES) {
    throw new AvatarImageError(
      "Não foi possível preparar a imagem. Tente outra foto."
    )
  }

  return blob
}

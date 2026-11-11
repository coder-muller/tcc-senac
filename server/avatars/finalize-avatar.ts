"use server"

import {
  AVATAR_MAX_BYTES,
  AVATAR_OBJECT_CACHE_CONTROL,
  avatarContentTypeForExtension,
  buildAvatarKey,
  buildAvatarUrl,
  parseAvatarTmpKey,
} from "@/lib/storage/avatar-policy"
import { copyObject, deleteObject, headObject } from "@/lib/storage/objects"
import { deleteTmpObject } from "@/server/documents/finalize-tmp-upload"

import { commitAvatar, resolveAvatarOwner } from "./avatar-owner"
import { finalizeAvatarSchema, type FinalizeAvatarInput } from "./avatar-schema"

export async function finalizeAvatar(
  input: FinalizeAvatarInput
): Promise<{ data: { image: string } } | { error: string }> {
  const result = finalizeAvatarSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const resolved = await resolveAvatarOwner(result.data.target)

  if ("error" in resolved) {
    return { error: resolved.error }
  }

  const owner = resolved.data
  const parsedKey = parseAvatarTmpKey(
    result.data.key,
    owner.kind,
    owner.ownerId
  )

  if (!parsedKey) {
    return { error: "Arquivo inválido" }
  }

  let object: Awaited<ReturnType<typeof headObject>>

  try {
    object = await headObject(result.data.key)
  } catch {
    return { error: "Não foi possível confirmar o arquivo. Tente novamente." }
  }

  if (!object) {
    return { error: "Arquivo não encontrado. Envie novamente." }
  }

  if (object.contentLength <= 0 || object.contentLength > AVATAR_MAX_BYTES) {
    return { error: "A imagem deve ter no máximo 1 MB" }
  }

  const contentType = avatarContentTypeForExtension(parsedKey.extension)

  if (object.contentType !== contentType) {
    return { error: "Envie uma imagem WebP ou JPEG" }
  }

  const finalKey = buildAvatarKey(parsedKey)

  try {
    await copyObject(result.data.key, finalKey, {
      contentType,
      cacheControl: AVATAR_OBJECT_CACHE_CONTROL,
    })
  } catch {
    return { error: "Não foi possível salvar a imagem. Tente novamente." }
  }

  const image = buildAvatarUrl(parsedKey)
  let saved: Awaited<ReturnType<typeof commitAvatar>>

  try {
    saved = await commitAvatar(owner, image)
  } catch {
    saved = { error: "Não foi possível salvar a imagem. Tente novamente." }
  }

  if ("error" in saved) {
    try {
      await deleteObject(finalKey)
    } catch {
      // nothing references the copy; it goes with the owner
    }

    return { error: saved.error }
  }

  await deleteTmpObject(result.data.key)

  return { data: { image } }
}

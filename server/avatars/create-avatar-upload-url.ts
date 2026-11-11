"use server"

import { buildAvatarTmpKey } from "@/lib/storage/avatar-policy"
import { createPresignedPutUrl } from "@/lib/storage/objects"

import { resolveAvatarOwner } from "./avatar-owner"
import {
  createAvatarUploadUrlSchema,
  type CreateAvatarUploadUrlInput,
} from "./avatar-schema"

export async function createAvatarUploadUrl(
  input: CreateAvatarUploadUrlInput
): Promise<{ data: { url: string; key: string } } | { error: string }> {
  const result = createAvatarUploadUrlSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const owner = await resolveAvatarOwner(result.data.target)

  if ("error" in owner) {
    return { error: owner.error }
  }

  const key = buildAvatarTmpKey({
    kind: owner.data.kind,
    ownerId: owner.data.ownerId,
    contentType: result.data.contentType,
  })

  try {
    const url = await createPresignedPutUrl({
      key,
      contentType: result.data.contentType,
      contentLength: result.data.size,
    })

    return { data: { url, key } }
  } catch {
    return { error: "Não foi possível preparar o envio. Tente novamente." }
  }
}

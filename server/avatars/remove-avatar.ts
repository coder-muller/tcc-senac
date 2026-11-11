"use server"

import { commitAvatar, resolveAvatarOwner } from "./avatar-owner"
import { removeAvatarSchema, type RemoveAvatarInput } from "./avatar-schema"

export async function removeAvatar(
  input: RemoveAvatarInput
): Promise<{ data: { image: null } } | { error: string }> {
  const result = removeAvatarSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const owner = await resolveAvatarOwner(result.data.target)

  if ("error" in owner) {
    return { error: owner.error }
  }

  try {
    const saved = await commitAvatar(owner.data, null)

    if ("error" in saved) {
      return { error: saved.error }
    }

    return { data: { image: null } }
  } catch {
    return { error: "Não foi possível remover a imagem. Tente novamente." }
  }
}

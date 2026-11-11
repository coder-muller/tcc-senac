import { z } from "zod"

import {
  AVATAR_CONTENT_TYPES,
  AVATAR_MAX_BYTES,
} from "@/lib/storage/avatar-policy"

const targetSchema = z.enum(["user", "organization"], "Destino inválido")

export const createAvatarUploadUrlSchema = z.object({
  target: targetSchema,
  contentType: z.enum(AVATAR_CONTENT_TYPES, "Envie uma imagem WebP ou JPEG"),
  size: z
    .number()
    .int("Tamanho de arquivo inválido")
    .positive("Tamanho de arquivo inválido")
    .max(AVATAR_MAX_BYTES, "A imagem deve ter no máximo 1 MB"),
})

export const finalizeAvatarSchema = z.object({
  target: targetSchema,
  key: z.string().min(1, "Arquivo inválido").max(512, "Arquivo inválido"),
})

export const removeAvatarSchema = z.object({
  target: targetSchema,
})

export type CreateAvatarUploadUrlInput = z.input<
  typeof createAvatarUploadUrlSchema
>
export type FinalizeAvatarInput = z.input<typeof finalizeAvatarSchema>
export type RemoveAvatarInput = z.input<typeof removeAvatarSchema>

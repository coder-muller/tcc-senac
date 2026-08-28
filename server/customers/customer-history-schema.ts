import { z } from "zod"

import { parseDateValue, toDateValue } from "@/lib/formatters"
import {
  isFdiNumber,
  parseToothSurfaces,
  TOOTH_SURFACES,
  type FdiNumber,
  type ToothSurface,
} from "@/lib/odontogram"
import { MAX_FILES_PER_DROP } from "@/lib/storage/upload-policy"
import { originalNameSchema } from "@/server/documents/document-schema"

export const CUSTOMER_HISTORY_PAGE_SIZE = 20
export const REMOVED_HISTORY_AUTHOR_NAME = "Membro removido"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

export const historyDescriptionSchema = z
  .string()
  .trim()
  .min(1, "Informe o que aconteceu")
  .max(2000, "A descrição deve ter no máximo 2000 caracteres")

export const historyDateOnlySchema = z
  .string()
  .regex(dateOnlyPattern, "Data inválida")
  .refine((value) => parseDateValue(value) !== null, "Data inválida")

export const historyOccurredOnSchema = historyDateOnlySchema.refine((value) => {
  const parsed = parseDateValue(value)
  const today = parseDateValue(toDateValue(new Date()))

  if (!parsed || !today) return false

  return parsed <= today
}, "A data não pode ser no futuro")

export const historyEntryIdSchema = z.object({
  id: z.uuid("Registro inválido"),
  customerId: z.uuid("Cliente inválido"),
})

export const toothFdiSchema = z
  .string()
  .refine((value): value is FdiNumber => isFdiNumber(value), "Dente inválido")

export const toothSurfaceSchema = z.enum(TOOTH_SURFACES, "Face inválida")

export const historyWriteSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  description: historyDescriptionSchema,
  occurredOn: historyOccurredOnSchema,
})

export const historyPendingUploadSchema = z.object({
  key: z.string().min(1, "Arquivo inválido"),
  originalName: originalNameSchema,
})

export const historyAttachmentsInputSchema = z.object({
  uploads: z
    .array(historyPendingUploadSchema)
    .max(
      MAX_FILES_PER_DROP,
      `No máximo ${MAX_FILES_PER_DROP} anexos por registro`
    )
    .default([]),
  documentIds: z
    .array(z.uuid("Documento inválido"))
    .max(
      MAX_FILES_PER_DROP,
      `No máximo ${MAX_FILES_PER_DROP} anexos por registro`
    )
    .default([]),
})

export const createCustomerHistorySchema = historyWriteSchema
  .merge(historyAttachmentsInputSchema)
  .extend({
    toothFdi: toothFdiSchema.optional(),
    toothSurfaces: z.array(toothSurfaceSchema).max(5).optional(),
  })
  .superRefine((value, ctx) => {
    if ((value.toothSurfaces?.length ?? 0) > 0 && !value.toothFdi) {
      ctx.addIssue({
        code: "custom",
        message: "Informe o dente das faces",
        path: ["toothFdi"],
      })
    }
  })

export const updateCustomerHistorySchema = historyEntryIdSchema
  .merge(
    z.object({
      description: historyDescriptionSchema,
      occurredOn: historyOccurredOnSchema,
    })
  )
  .merge(historyAttachmentsInputSchema)

export const deleteCustomerHistorySchema = historyEntryIdSchema

export const customerHistoryCursorSchema = z.object({
  occurredOn: historyDateOnlySchema,
  createdAt: z.coerce
    .date("Data inválida")
    .refine((value) => !Number.isNaN(value.getTime()), "Data inválida"),
  id: z.uuid("Registro inválido"),
})

export const getCustomerHistorySchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  toothFdi: toothFdiSchema.optional(),
  cursor: customerHistoryCursorSchema.optional(),
  limit: z.coerce
    .number()
    .int("O limite deve ser um número inteiro")
    .min(1, "O limite deve ser maior que 0")
    .max(CUSTOMER_HISTORY_PAGE_SIZE, "O limite deve ser no máximo 20")
    .default(CUSTOMER_HISTORY_PAGE_SIZE),
})

export const getCustomerOdontogramMarksSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
})

export type CustomerHistoryAuthor = {
  id: string | null
  name: string
  image: string | null
}

export type HistoryAttachment = {
  id: string
  label: string
  originalName: string
  contentType: string
}

export type CustomerHistoryEntry = {
  id: string
  customerId: string
  description: string
  occurredOn: string
  toothFdi: FdiNumber | null
  toothSurfaces: ToothSurface[]
  createdAt: Date
  updatedAt: Date
  author: CustomerHistoryAuthor
  attachments: HistoryAttachment[]
}

export type OdontogramMark = {
  toothFdi: FdiNumber
  surfaces: ToothSurface[]
  hasWholeTooth: boolean
  noteCount: number
}

export type CustomerHistoryCursor = {
  occurredOn: string
  createdAt: Date
  id: string
}

export function normalizeHistoryTooth(
  toothFdi: string | null | undefined,
  toothSurfaces: unknown
): { toothFdi: FdiNumber | null; toothSurfaces: ToothSurface[] } {
  if (!toothFdi || !isFdiNumber(toothFdi)) {
    return { toothFdi: null, toothSurfaces: [] }
  }

  return {
    toothFdi,
    toothSurfaces: parseToothSurfaces(toothSurfaces),
  }
}

export type CreateCustomerHistoryInput = z.input<
  typeof createCustomerHistorySchema
>
export type CreateCustomerHistoryData = z.output<
  typeof createCustomerHistorySchema
>

export type UpdateCustomerHistoryInput = z.input<
  typeof updateCustomerHistorySchema
>
export type UpdateCustomerHistoryData = z.output<
  typeof updateCustomerHistorySchema
>

export type DeleteCustomerHistoryInput = z.input<
  typeof deleteCustomerHistorySchema
>
export type DeleteCustomerHistoryData = z.output<
  typeof deleteCustomerHistorySchema
>

export type GetCustomerHistoryInput = z.input<typeof getCustomerHistorySchema>
export type GetCustomerHistoryData = z.output<typeof getCustomerHistorySchema>

export type GetCustomerOdontogramMarksInput = z.input<
  typeof getCustomerOdontogramMarksSchema
>

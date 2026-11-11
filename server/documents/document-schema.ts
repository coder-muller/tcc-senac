import { z } from "zod"

import { LIST_PAGE_SIZE } from "@/lib/list-page"
import {
  ALLOWED_CONTENT_TYPES,
  MAX_FILE_SIZE_BYTES,
  MAX_LABEL_LENGTH,
  MAX_ORIGINAL_NAME_LENGTH,
  isAllowedContentType,
} from "@/lib/storage/upload-policy"

export const documentLabelSchema = z
  .string()
  .trim()
  .min(1, "Informe um nome para o arquivo")
  .max(
    MAX_LABEL_LENGTH,
    `O nome deve ter no máximo ${MAX_LABEL_LENGTH} caracteres`
  )

export const originalNameSchema = z
  .string()
  .trim()
  .min(1, "Nome do arquivo inválido")
  .max(
    MAX_ORIGINAL_NAME_LENGTH,
    `O nome do arquivo deve ter no máximo ${MAX_ORIGINAL_NAME_LENGTH} caracteres`
  )

export const createUploadUrlSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  contentType: z
    .string()
    .refine(
      isAllowedContentType,
      "Tipo não permitido. Envie JPEG, PNG, WebP, HEIC ou PDF."
    ),
  size: z
    .number()
    .int("Tamanho de arquivo inválido.")
    .positive("Tamanho de arquivo inválido.")
    .max(MAX_FILE_SIZE_BYTES, "Arquivo maior que 50 MB."),
})

export const completeUploadSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  key: z.string().min(1, "Arquivo inválido"),
  originalName: originalNameSchema,
  label: documentLabelSchema.optional(),
  historyId: z.uuid("Registro inválido").optional(),
})

export const customerDocumentFilters = ["all", "image", "pdf"] as const
export type CustomerDocumentFilter = (typeof customerDocumentFilters)[number]

export const customerDocumentSorts = ["recent", "oldest", "name"] as const
export type CustomerDocumentSort = (typeof customerDocumentSorts)[number]

export const organizationStorageSorts = ["size", "recent", "name"] as const
export type OrganizationStorageSort = (typeof organizationStorageSorts)[number]

export const getCustomerDocumentsSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  type: z.enum(customerDocumentFilters, "Tipo inválido").default("all"),
  sort: z.enum(customerDocumentSorts, "Ordenação inválida").default("recent"),
  search: z
    .string()
    .trim()
    .max(128, "A busca deve ter no máximo 128 caracteres")
    .optional()
    .transform((value) => value || undefined),
  page: z.coerce
    .number()
    .int("A página deve ser um número inteiro")
    .min(1, "A página deve ser maior que 0")
    .default(1),
  limit: z.coerce
    .number()
    .int("O limite deve ser um número inteiro")
    .min(1, "O limite deve ser maior que 0")
    .max(100, "O limite deve ser no máximo 100")
    .default(LIST_PAGE_SIZE),
})

export const documentIdSchema = z.object({
  id: z.uuid("Documento inválido"),
  customerId: z.uuid("Cliente inválido"),
})

export const getDocumentUrlSchema = documentIdSchema.extend({
  disposition: z.enum(["inline", "attachment"]),
})

export const updateDocumentLabelSchema = documentIdSchema.extend({
  label: documentLabelSchema,
})

export const deleteDocumentSchema = documentIdSchema

export type CreateUploadUrlInput = z.input<typeof createUploadUrlSchema>
export type CompleteUploadInput = z.input<typeof completeUploadSchema>
export type GetCustomerDocumentsInput = z.input<
  typeof getCustomerDocumentsSchema
>
export type GetDocumentUrlInput = z.input<typeof getDocumentUrlSchema>
export type UpdateDocumentLabelInput = z.input<typeof updateDocumentLabelSchema>
export type DeleteDocumentInput = z.input<typeof deleteDocumentSchema>

export type CustomerDocumentListItem = {
  id: string
  customerId: string
  historyId: string | null
  label: string
  originalName: string
  contentType: (typeof ALLOWED_CONTENT_TYPES)[number] | string
  sizeBytes: number
  createdAt: Date
  updatedAt: Date
  previewUrl?: string | null
}

export const getOrganizationStorageSchema = z.object({
  search: z
    .string()
    .trim()
    .max(128, "A busca deve ter no máximo 128 caracteres")
    .optional()
    .transform((value) => value || undefined),
  type: z.enum(customerDocumentFilters, "Tipo inválido").default("all"),
  sort: z.enum(organizationStorageSorts, "Ordenação inválida").default("size"),
  page: z.coerce
    .number()
    .int("A página deve ser um número inteiro")
    .min(1, "A página deve ser maior que 0")
    .default(1),
  limit: z.coerce
    .number()
    .int("O limite deve ser um número inteiro")
    .min(1, "O limite deve ser maior que 0")
    .max(100, "O limite deve ser no máximo 100")
    .default(LIST_PAGE_SIZE),
})

export type GetOrganizationStorageInput = z.input<
  typeof getOrganizationStorageSchema
>

export const DELETE_DOCUMENTS_MAX = 100

export const deleteDocumentsSchema = z.object({
  /** Set from a customer's page so a stale id from another customer is
   *  refused, the way the single delete does. */
  customerId: z.uuid("Cliente inválido").optional(),
  ids: z
    .array(z.uuid("Documento inválido"))
    .min(1, "Selecione ao menos um documento")
    .max(
      DELETE_DOCUMENTS_MAX,
      `Selecione no máximo ${DELETE_DOCUMENTS_MAX} documentos`
    ),
})
export type DeleteDocumentsInput = z.input<typeof deleteDocumentsSchema>

export type PaginatedDocuments = {
  data: CustomerDocumentListItem[]
  total: number
}

export type OrganizationStorageDocument = CustomerDocumentListItem & {
  customerName: string
}

export type OrganizationStorage = {
  usedBytes: number
  limitBytes: number
  fileCount: number
  data: OrganizationStorageDocument[]
  total: number
}

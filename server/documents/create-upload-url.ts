"use server"

import { requireCustomerAccess } from "@/server/customers/customer-access"
import { requireCustomerInOrganization } from "@/server/customers/require-customer-in-organization"
import { createPresignedPutUrl } from "@/lib/storage/objects"
import { buildTmpKey, validateUpload } from "@/lib/storage/upload-policy"

import {
  createUploadUrlSchema,
  type CreateUploadUrlInput,
} from "./document-schema"

export async function createUploadUrl(
  input: CreateUploadUrlInput
): Promise<{ data: { url: string; key: string } } | { error: string }> {
  const result = createUploadUrlSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireCustomerAccess(
    "create",
    "Você não tem permissão para enviar documentos"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const customer = await requireCustomerInOrganization(
    result.data.customerId,
    context.data.organizationId
  )

  if ("error" in customer) {
    return { error: customer.error }
  }

  const upload = validateUpload(result.data.contentType, result.data.size)

  if ("error" in upload) {
    return { error: upload.error }
  }

  const key = buildTmpKey(context.data.organizationId, upload.contentType)

  try {
    const url = await createPresignedPutUrl({
      key,
      contentType: upload.contentType,
      contentLength: upload.size,
    })

    return { data: { url, key } }
  } catch {
    return { error: "Não foi possível preparar o envio. Tente novamente." }
  }
}

"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { isUniqueViolation } from "@/lib/db/errors"
import { customerDocuments } from "@/lib/db/schema"
import { requireCustomerAccess } from "@/server/customers/customer-access"
import { requireCustomerInOrganization } from "@/server/customers/require-customer-in-organization"
import { copyObject, deleteObject, headObject } from "@/lib/storage/objects"
import {
  buildFinalKey,
  contentTypeForExtension,
  defaultLabelFromOriginalName,
  isAllowedContentType,
  MAX_FILE_SIZE_BYTES,
  parseTmpKey,
  sanitizeOriginalName,
} from "@/lib/storage/upload-policy"

import {
  completeUploadSchema,
  type CompleteUploadInput,
  type CustomerDocumentListItem,
} from "./document-schema"

function toListItem(
  document: typeof customerDocuments.$inferSelect
): CustomerDocumentListItem {
  return {
    id: document.id,
    customerId: document.customerId,
    label: document.label,
    originalName: document.originalName,
    contentType: document.contentType,
    sizeBytes: document.sizeBytes,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  }
}

async function findDocumentByStorageKey(input: {
  storageKey: string
  organizationId: string
  customerId: string
}) {
  const [document] = await db
    .select()
    .from(customerDocuments)
    .where(
      and(
        eq(customerDocuments.storageKey, input.storageKey),
        eq(customerDocuments.organizationId, input.organizationId),
        eq(customerDocuments.customerId, input.customerId)
      )
    )
    .limit(1)

  return document ?? null
}

async function deleteTmpObject(key: string) {
  try {
    await deleteObject(key)
  } catch {
    // tmp lifecycle removes abandoned objects
  }
}

export async function completeUpload(
  input: CompleteUploadInput
): Promise<{ data: CustomerDocumentListItem } | { error: string }> {
  const result = completeUploadSchema.safeParse(input)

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

  const parsedKey = parseTmpKey(result.data.key, context.data.organizationId)

  if (!parsedKey) {
    return { error: "Arquivo inválido" }
  }

  const expectedContentType = contentTypeForExtension(parsedKey.extension)

  if (!expectedContentType) {
    return { error: "Tipo não permitido. Envie JPEG, PNG, WebP, HEIC ou PDF." }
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

  if (object.contentLength <= 0 || object.contentLength > MAX_FILE_SIZE_BYTES) {
    return { error: "Tamanho de arquivo inválido." }
  }

  const contentType =
    object.contentType && isAllowedContentType(object.contentType)
      ? object.contentType
      : expectedContentType

  const originalName = sanitizeOriginalName(result.data.originalName)
  const label =
    result.data.label?.trim() || defaultLabelFromOriginalName(originalName)
  const finalKey = buildFinalKey({
    organizationId: context.data.organizationId,
    customerId: result.data.customerId,
    objectId: parsedKey.objectId,
    extension: parsedKey.extension,
  })
  const now = new Date()

  const existing = await findDocumentByStorageKey({
    storageKey: finalKey,
    organizationId: context.data.organizationId,
    customerId: result.data.customerId,
  })

  if (existing) {
    await deleteTmpObject(result.data.key)
    return { data: toListItem(existing) }
  }

  try {
    await copyObject(result.data.key, finalKey)
  } catch {
    return { error: "Não foi possível salvar o arquivo. Tente novamente." }
  }

  try {
    const [document] = await db
      .insert(customerDocuments)
      .values({
        id: crypto.randomUUID(),
        organizationId: context.data.organizationId,
        customerId: result.data.customerId,
        label,
        originalName,
        contentType,
        sizeBytes: object.contentLength,
        storageKey: finalKey,
        createdByUserId: context.data.userId,
        createdAt: now,
        updatedAt: now,
      })
      .returning()

    if (!document) {
      try {
        await deleteObject(finalKey)
      } catch {
        // insert did not persist; leftover object is safer than a raced delete
      }
      return { error: "Não foi possível salvar o arquivo. Tente novamente." }
    }

    await deleteTmpObject(result.data.key)

    return { data: toListItem(document) }
  } catch (error) {
    if (isUniqueViolation(error)) {
      const existingDocument = await findDocumentByStorageKey({
        storageKey: finalKey,
        organizationId: context.data.organizationId,
        customerId: result.data.customerId,
      })

      if (existingDocument) {
        await deleteTmpObject(result.data.key)
        return { data: toListItem(existingDocument) }
      }

      return { error: "Não foi possível salvar o arquivo. Tente novamente." }
    }

    try {
      await deleteObject(finalKey)
    } catch {
      // insert failed; keep the copied object rather than risking a raced delete
    }

    return { error: "Não foi possível salvar o arquivo. Tente novamente." }
  }
}

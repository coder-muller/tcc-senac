import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { isUniqueViolation } from "@/lib/db/errors"
import { customerDocuments, type CustomerDocument } from "@/lib/db/schema"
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
import { exceedsStorageLimit } from "@/lib/storage/storage-limit"

import {
  getStorageQuota,
  lockStorageQuota,
  type StorageQuota,
} from "./get-storage-quota"

export const STORAGE_LIMIT_ERROR =
  "Limite de armazenamento atingido. Fale com o suporte."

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

export async function deleteTmpObject(key: string) {
  try {
    await deleteObject(key)
  } catch {
    // tmp lifecycle removes abandoned objects
  }
}

export type FinalizeTmpUploadInput = {
  organizationId: string
  customerId: string
  userId: string
  key: string
  originalName: string
  label?: string
  historyId?: string | null
  /** Leaves the tmp object to the caller, which removes it once its whole
   *  batch is saved; a refused batch can then be retried as is. */
  keepTmp?: boolean
}

export async function finalizeTmpUpload(
  input: FinalizeTmpUploadInput
): Promise<{ data: CustomerDocument } | { error: string }> {
  const parsedKey = parseTmpKey(input.key, input.organizationId)
  const releaseTmp = () =>
    input.keepTmp ? Promise.resolve() : deleteTmpObject(input.key)

  if (!parsedKey) {
    return { error: "Arquivo inválido" }
  }

  const expectedContentType = contentTypeForExtension(parsedKey.extension)

  if (!expectedContentType) {
    return { error: "Tipo não permitido. Envie JPEG, PNG, WebP, HEIC ou PDF." }
  }

  let object: Awaited<ReturnType<typeof headObject>>

  try {
    object = await headObject(input.key)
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

  const originalName = sanitizeOriginalName(input.originalName)
  const label =
    input.label?.trim() || defaultLabelFromOriginalName(originalName)
  const finalKey = buildFinalKey({
    organizationId: input.organizationId,
    customerId: input.customerId,
    objectId: parsedKey.objectId,
    extension: parsedKey.extension,
  })
  const now = new Date()
  const historyId = input.historyId ?? null

  const existing = await findDocumentByStorageKey({
    storageKey: finalKey,
    organizationId: input.organizationId,
    customerId: input.customerId,
  })

  if (existing) {
    await releaseTmp()

    if (historyId && existing.historyId == null) {
      const [linked] = await db
        .update(customerDocuments)
        .set({ historyId, updatedAt: now })
        .where(eq(customerDocuments.id, existing.id))
        .returning()

      return { data: linked ?? existing }
    }

    return { data: existing }
  }

  let quota: StorageQuota

  try {
    quota = await getStorageQuota(input.organizationId)
  } catch {
    return { error: "Não foi possível salvar o arquivo. Tente novamente." }
  }

  // The tmp object stays so a save can be retried once there is room again.
  if (exceedsStorageLimit({ ...quota, incomingBytes: object.contentLength })) {
    return { error: STORAGE_LIMIT_ERROR }
  }

  try {
    await copyObject(input.key, finalKey)
  } catch {
    return { error: "Não foi possível salvar o arquivo. Tente novamente." }
  }

  try {
    const document = await db.transaction(async (tx) => {
      await lockStorageQuota(input.organizationId, tx)

      // A concurrent finalize of the same file may have saved it already.
      const [saved] = await tx
        .select()
        .from(customerDocuments)
        .where(eq(customerDocuments.storageKey, finalKey))
        .limit(1)

      if (saved) {
        return saved
      }

      const lockedQuota = await getStorageQuota(input.organizationId, tx)

      if (
        exceedsStorageLimit({
          ...lockedQuota,
          incomingBytes: object.contentLength,
        })
      ) {
        return STORAGE_LIMIT_ERROR
      }

      const [inserted] = await tx
        .insert(customerDocuments)
        .values({
          id: crypto.randomUUID(),
          organizationId: input.organizationId,
          customerId: input.customerId,
          historyId,
          label,
          originalName,
          contentType,
          sizeBytes: object.contentLength,
          storageKey: finalKey,
          createdByUserId: input.userId,
          createdAt: now,
          updatedAt: now,
        })
        .returning()

      return inserted
    })

    if (document === STORAGE_LIMIT_ERROR) {
      try {
        await deleteObject(finalKey)
      } catch {
        // nothing references the copy; tmp stays for a retry
      }
      return { error: STORAGE_LIMIT_ERROR }
    }

    if (!document) {
      try {
        await deleteObject(finalKey)
      } catch {
        // insert did not persist; leftover object is safer than a raced delete
      }
      return { error: "Não foi possível salvar o arquivo. Tente novamente." }
    }

    await releaseTmp()

    return { data: document }
  } catch (error) {
    if (isUniqueViolation(error)) {
      const existingDocument = await findDocumentByStorageKey({
        storageKey: finalKey,
        organizationId: input.organizationId,
        customerId: input.customerId,
      })

      if (existingDocument) {
        await releaseTmp()
        return { data: existingDocument }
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

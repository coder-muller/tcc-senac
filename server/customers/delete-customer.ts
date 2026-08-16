"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customers } from "@/lib/db/schema"
import {
  deleteStorageObjects,
  listCustomerDocumentStorageKeys,
} from "@/server/documents/delete-customer-objects"

import { requireCustomerAccess } from "./customer-access"
import { customerIdSchema } from "./customer-schema"

export async function deleteCustomer(input: {
  id: string
}): Promise<{ data: { success: true } } | { error: string }> {
  const result = customerIdSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Cliente inválido" }
  }

  const context = await requireCustomerAccess(
    "delete",
    "Você não tem permissão para excluir clientes"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  let storageKeys: string[]

  try {
    storageKeys = await listCustomerDocumentStorageKeys({
      customerId: result.data.id,
      organizationId: context.data.organizationId,
    })
  } catch {
    return { error: "Não foi possível excluir os documentos do cliente" }
  }

  const [deleted] = await db
    .delete(customers)
    .where(
      and(
        eq(customers.id, result.data.id),
        eq(customers.organizationId, context.data.organizationId)
      )
    )
    .returning({ id: customers.id })

  if (!deleted) {
    return { error: "Cliente não encontrado" }
  }

  try {
    await deleteStorageObjects(storageKeys)
  } catch {
    // customer row is already gone; leftover objects are preferable to listed missing files
  }

  return { data: { success: true } }
}

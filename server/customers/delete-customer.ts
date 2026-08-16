"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments, customers } from "@/lib/db/schema"
import { deleteStorageObjects } from "@/server/documents/delete-customer-objects"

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
    const outcome = await db.transaction(async (tx) => {
      const [customer] = await tx
        .select({ id: customers.id })
        .from(customers)
        .where(
          and(
            eq(customers.id, result.data.id),
            eq(customers.organizationId, context.data.organizationId)
          )
        )
        .for("update")
        .limit(1)

      if (!customer) {
        return { found: false as const }
      }

      const documents = await tx
        .select({ storageKey: customerDocuments.storageKey })
        .from(customerDocuments)
        .where(
          and(
            eq(customerDocuments.customerId, customer.id),
            eq(customerDocuments.organizationId, context.data.organizationId)
          )
        )

      const [deleted] = await tx
        .delete(customers)
        .where(
          and(
            eq(customers.id, customer.id),
            eq(customers.organizationId, context.data.organizationId)
          )
        )
        .returning({ id: customers.id })

      if (!deleted) {
        return { found: false as const }
      }

      return {
        found: true as const,
        storageKeys: documents.map((document) => document.storageKey),
      }
    })

    if (!outcome.found) {
      return { error: "Cliente não encontrado" }
    }

    storageKeys = outcome.storageKeys
  } catch {
    return { error: "Não foi possível excluir os documentos do cliente" }
  }

  try {
    await deleteStorageObjects(storageKeys)
  } catch {
    // customer row is already gone; leftover objects are preferable to listed missing files
  }

  return { data: { success: true } }
}

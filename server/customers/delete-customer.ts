"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments, customers } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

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

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  try {
    const outcome = await db.transaction(async (tx) => {
      const [customer] = await tx
        .select()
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

      const [document] = await tx
        .select({ id: customerDocuments.id })
        .from(customerDocuments)
        .where(
          and(
            eq(customerDocuments.customerId, customer.id),
            eq(customerDocuments.organizationId, context.data.organizationId)
          )
        )
        .limit(1)

      if (document) {
        return { found: true as const, hasDocuments: true as const }
      }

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

      await recordAuditLog(tx, {
        organizationId: context.data.organizationId,
        actor,
        action: "customer.delete",
        entityType: "customer",
        entityId: customer.id,
        entityLabel: customer.name,
        previous: customer,
        next: null,
      })

      return {
        found: true as const,
        hasDocuments: false as const,
      }
    })

    if (!outcome.found) {
      return { error: "Cliente não encontrado" }
    }

    if (outcome.hasDocuments) {
      return {
        error:
          "Este cliente tem documentos vinculados. Exclua os documentos antes de excluir o cliente.",
      }
    }
  } catch (error) {
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    return { error: "Não foi possível excluir o cliente" }
  }

  return { data: { success: true } }
}

"use server"

import { and, eq, inArray } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments, customers } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireCustomerAccess } from "./customer-access"
import { deleteCustomersSchema } from "./customer-schema"

// Deletes the whole batch or nothing: one customer with documents holds
// the rest back so the list never lands half-way.
export async function deleteCustomers(input: {
  ids: string[]
}): Promise<{ data: { deleted: number } } | { error: string }> {
  const result = deleteCustomersSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Clientes inválidos" }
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

  const organizationId = context.data.organizationId
  const ids = [...new Set(result.data.ids)]

  const outcome = await db.transaction(async (tx) => {
    const found = await tx
      .select()
      .from(customers)
      .where(
        and(
          inArray(customers.id, ids),
          eq(customers.organizationId, organizationId)
        )
      )
      .for("update")

    if (found.length !== ids.length) {
      return { kind: "missing" as const }
    }

    const withDocuments = await tx
      .selectDistinct({ customerId: customerDocuments.customerId })
      .from(customerDocuments)
      .where(
        and(
          inArray(customerDocuments.customerId, ids),
          eq(customerDocuments.organizationId, organizationId)
        )
      )

    if (withDocuments.length > 0) {
      return { kind: "documents" as const, count: withDocuments.length }
    }

    await tx
      .delete(customers)
      .where(
        and(
          inArray(customers.id, ids),
          eq(customers.organizationId, organizationId)
        )
      )

    return { kind: "deleted" as const, customers: found }
  })

  if (outcome.kind === "missing") {
    return { error: "Um dos clientes não foi encontrado" }
  }

  if (outcome.kind === "documents") {
    return {
      error:
        outcome.count === 1
          ? "Um dos clientes tem documentos vinculados. Exclua os documentos antes de excluir o cliente."
          : `${outcome.count} clientes têm documentos vinculados. Exclua os documentos antes de excluir os clientes.`,
    }
  }

  await Promise.all(
    outcome.customers.map((customer) =>
      tryRecordAuditLog({
        organizationId,
        actor,
        action: "customer.delete",
        entityType: "customer",
        entityId: customer.id,
        entityLabel: customer.name,
        previous: customer,
        next: null,
      })
    )
  )

  // Events and transactions lose their customer with the row (`set null`),
  // so the calendar and finances in other tabs need to hear about it.
  publishRealtime({
    organizationId,
    topics: ["events", "transactions"],
  })

  return { data: { deleted: outcome.customers.length } }
}

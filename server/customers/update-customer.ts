"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customers, type Customer } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import { requireCustomerAccess } from "./customer-access"
import {
  updateCustomerSchema,
  type UpdateCustomerInput,
} from "./customer-schema"

export async function updateCustomer(
  input: UpdateCustomerInput
): Promise<{ data: Customer } | { error: string }> {
  const result = updateCustomerSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireCustomerAccess(
    "update",
    "Você não tem permissão para editar clientes"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const outcome = await db.transaction(async (tx) => {
    const [existing] = await tx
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

    if (!existing) {
      return { ok: false as const, error: "Cliente não encontrado" }
    }

    const [updated] = await tx
      .update(customers)
      .set({
        name: result.data.name,
        email: result.data.email,
        phone: result.data.phone,
        document: result.data.document,
        notes: result.data.notes,
        updatedAt: new Date(),
      })
      .where(eq(customers.id, result.data.id))
      .returning()

    if (!updated) {
      return {
        ok: false as const,
        error: "Não foi possível atualizar o cliente",
      }
    }

    return { ok: true as const, data: updated, existing }
  })

  if (!outcome.ok) {
    return { error: outcome.error }
  }

  await tryRecordAuditLog({
    organizationId: context.data.organizationId,
    actor,
    action: "customer.update",
    entityType: "customer",
    entityId: outcome.data.id,
    entityLabel: outcome.data.name,
    previous: outcome.existing,
    next: outcome.data,
  })

  return { data: outcome.data }
}

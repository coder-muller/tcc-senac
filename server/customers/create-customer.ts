"use server"

import { db } from "@/lib/db"
import { customers, type Customer } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import { requireCustomerAccess } from "./customer-access"
import {
  createCustomerSchema,
  type CreateCustomerInput,
} from "./customer-schema"

export async function createCustomer(
  input: CreateCustomerInput
): Promise<{ data: Customer } | { error: string }> {
  const result = createCustomerSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireCustomerAccess(
    "create",
    "Você não tem permissão para criar clientes"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const now = new Date()

  const [customer] = await db
    .insert(customers)
    .values({
      id: crypto.randomUUID(),
      organizationId: context.data.organizationId,
      name: result.data.name,
      email: result.data.email,
      phone: result.data.phone,
      document: result.data.document,
      notes: result.data.notes,
      createdAt: now,
      updatedAt: now,
    })
    .returning()

  if (!customer) {
    return { error: "Não foi possível criar o cliente" }
  }

  await tryRecordAuditLog({
    organizationId: context.data.organizationId,
    actor,
    action: "customer.create",
    entityType: "customer",
    entityId: customer.id,
    entityLabel: customer.name,
    previous: null,
    next: customer,
  })

  return { data: customer }
}

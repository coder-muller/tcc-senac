"use server"

import { db } from "@/lib/db"
import { customers, type Customer } from "@/lib/db/schema"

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

  return { data: customer }
}

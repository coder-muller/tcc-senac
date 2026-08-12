"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customers, type Customer } from "@/lib/db/schema"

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

  const [existing] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(
      and(
        eq(customers.id, result.data.id),
        eq(customers.organizationId, context.data.organizationId)
      )
    )
    .limit(1)

  if (!existing) {
    return { error: "Cliente não encontrado" }
  }

  const [customer] = await db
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

  if (!customer) {
    return { error: "Não foi possível atualizar o cliente" }
  }

  return { data: customer }
}

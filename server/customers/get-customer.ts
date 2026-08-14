"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customers, type Customer } from "@/lib/db/schema"

import { requireCustomerAccess } from "./customer-access"
import { customerIdSchema } from "./customer-schema"

export async function getCustomer(input: {
  id: string
}): Promise<{ data: Customer } | { error: string }> {
  const result = customerIdSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Cliente inválido" }
  }

  const context = await requireCustomerAccess(
    "read",
    "Você não tem permissão para ver clientes"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const [customer] = await db
    .select()
    .from(customers)
    .where(
      and(
        eq(customers.id, result.data.id),
        eq(customers.organizationId, context.data.organizationId)
      )
    )
    .limit(1)

  if (!customer) {
    return { error: "Cliente não encontrado" }
  }

  return { data: customer }
}

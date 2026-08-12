import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customers } from "@/lib/db/schema"

export async function resolveEventCustomer(
  organizationId: string,
  customerId: string | null
): Promise<{ data: { id: string; name: string } | null } | { error: string }> {
  if (!customerId) {
    return { data: null }
  }

  const [customer] = await db
    .select({ id: customers.id, name: customers.name })
    .from(customers)
    .where(
      and(
        eq(customers.id, customerId),
        eq(customers.organizationId, organizationId)
      )
    )
    .limit(1)

  if (!customer) {
    return { error: "Cliente não encontrado" }
  }

  return { data: customer }
}

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customers } from "@/lib/db/schema"

export async function requireCustomerInOrganization(
  customerId: string,
  organizationId: string
): Promise<{ data: { id: string } } | { error: string }> {
  const [customer] = await db
    .select({ id: customers.id })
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

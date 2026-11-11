import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customers } from "@/lib/db/schema"

/**
 * Pass the transaction handle when called inside `db.transaction`: the global
 * `db` would ask the pool for a second connection while the first is held.
 */
export async function resolveEventCustomer(
  organizationId: string,
  customerId: string | null,
  database: Pick<typeof db, "select"> = db
): Promise<{ data: { id: string; name: string } | null } | { error: string }> {
  if (!customerId) {
    return { data: null }
  }

  const [customer] = await database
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

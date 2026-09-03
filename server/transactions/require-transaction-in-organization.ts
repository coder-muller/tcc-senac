import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { transactions } from "@/lib/db/schema"

export async function requireTransactionInOrganization(
  transactionId: string,
  organizationId: string
): Promise<
  | {
      data: { id: string; eventId: string | null; installmentId: string | null }
    }
  | { error: string }
> {
  const [transaction] = await db
    .select({
      id: transactions.id,
      eventId: transactions.eventId,
      installmentId: transactions.installmentId,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.id, transactionId),
        eq(transactions.organizationId, organizationId)
      )
    )
    .limit(1)

  if (!transaction) {
    return { error: "Transação não encontrada" }
  }

  return { data: transaction }
}

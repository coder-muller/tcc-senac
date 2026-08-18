import type { TransactionType } from "@/lib/db/schema"

export const TRANSACTION_TYPE_LABEL: Record<TransactionType, string> = {
  INCOME: "Receita",
  EXPENSE: "Despesa",
}

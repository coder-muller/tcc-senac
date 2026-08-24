import type { PaymentMethod } from "@/lib/db/schema"

export const PAYMENT_METHOD_VALUES = [
  "CASH",
  "CREDIT_CARD",
  "DEBIT_CARD",
  "PIX",
  "TRANSFER",
  "OTHER",
] as const satisfies readonly PaymentMethod[]

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: "Dinheiro",
  CREDIT_CARD: "Cartão de crédito",
  DEBIT_CARD: "Cartão de débito",
  PIX: "Pix",
  TRANSFER: "Transferência",
  OTHER: "Outros",
}

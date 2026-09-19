import { formatBRL } from "@/lib/formatters"

import type { CustomerPayment } from "./types"

/**
 * A plan of one is either a payment left open on purpose or what is left of a
 * plan after deletions, so the label follows the state instead of the origin.
 */
export function paymentKindLabel(payment: CustomerPayment) {
  if (payment.seriesId) return `Sessão ${payment.number}/${payment.totalCount}`
  if (payment.source === "direct") return "À vista"
  if (payment.totalCount > 1) return `${payment.number}/${payment.totalCount}`

  return payment.transactionId ? "Única" : "Em aberto"
}

/** Sentence-case description used in dialog copy, e.g. "Parcela 2/3 de R$ 90,00". */
export function describePayment(payment: CustomerPayment) {
  const amount = formatBRL(payment.paidAmount ?? payment.amount)

  if (payment.seriesId) {
    return `Sessão ${payment.number}/${payment.totalCount} de ${amount}`
  }

  if (payment.source === "direct") return `Pagamento à vista de ${amount}`

  if (payment.totalCount > 1) {
    return `Parcela ${payment.number}/${payment.totalCount} de ${amount}`
  }

  return payment.transactionId
    ? `Pagamento de ${amount}`
    : `Pagamento em aberto de ${amount}`
}

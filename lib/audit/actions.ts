export const auditActions = [
  "customer.create",
  "customer.update",
  "customer.delete",
  "customer.history.create",
  "customer.history.update",
  "customer.history.delete",
  "customer.document.create",
  "customer.document.update",
  "customer.document.delete",
  "customer.payment.create",
  "customer.payment.delete",
  "event.create",
  "event.update",
  "event.delete",
  "event.cancel",
  "event.uncancel",
  "event.confirm",
  "event.unconfirm",
  "event.payment.create",
  "event.payment.delete",
  "event.installments.create",
  "event.installment.pending.create",
  "event.installment.update",
  "event.installment.delete",
  "event.installment.pay",
  "event.installment.unpay",
  "event.series.create",
  "event.series.update",
  "event.series.delete",
  "transaction.create",
  "transaction.update",
  "transaction.delete",
  "category.create",
  "category.update",
  "category.delete",
  "category.set_default",
  "anamnesis.update",
  "anamnesis.section.create",
  "anamnesis.section.update",
  "anamnesis.section.archive",
  "anamnesis.section.restore",
  "anamnesis.section.delete",
  "anamnesis.section.reorder",
  "anamnesis.question.create",
  "anamnesis.question.update",
  "anamnesis.question.archive",
  "anamnesis.question.restore",
  "anamnesis.question.delete",
  "anamnesis.question.reorder",
  "anamnesis.term.update",
  "anamnesis.template.seed",
  "organization.update",
  "organization.import",
  "member.role.update",
  "member.remove",
  "member.leave",
  "invitation.create",
  "invitation.cancel",
] as const

export type AuditAction = (typeof auditActions)[number]

export const auditActionSet = new Set<string>(auditActions)

export const auditEntityTypes = [
  "customer",
  "customer_history",
  "customer_document",
  "event",
  "transaction",
  "category",
  "anamnesis",
  "anamnesis_section",
  "anamnesis_question",
  "anamnesis_template",
  "organization",
  "member",
  "invitation",
] as const

export type AuditEntityType = (typeof auditEntityTypes)[number]

export const auditEntityTypeSet = new Set<string>(auditEntityTypes)

export const auditActionLabels: Record<AuditAction, string> = {
  "customer.create": "Criou cliente",
  "customer.update": "Atualizou cliente",
  "customer.delete": "Excluiu cliente",
  "customer.history.create": "Criou histórico de cliente",
  "customer.history.update": "Atualizou histórico de cliente",
  "customer.history.delete": "Excluiu histórico de cliente",
  "customer.document.create": "Adicionou documento de cliente",
  "customer.document.update": "Renomeou documento de cliente",
  "customer.document.delete": "Excluiu documento de cliente",
  "event.create": "Criou evento",
  "event.update": "Atualizou evento",
  "event.delete": "Excluiu evento",
  "event.cancel": "Cancelou evento",
  "event.uncancel": "Reativou evento",
  "event.confirm": "Confirmou evento",
  "event.unconfirm": "Desfez confirmação de evento",
  "customer.payment.create": "Registrou pagamento de cliente",
  "customer.payment.delete": "Excluiu pagamento de cliente",
  "event.payment.create": "Registrou pagamento de evento",
  "event.payment.delete": "Removeu pagamento de evento",
  "event.installments.create": "Criou parcelamento de evento",
  "event.installment.pending.create": "Registrou pagamento em aberto de evento",
  "event.installment.update": "Atualizou parcela",
  "event.installment.delete": "Excluiu parcela",
  "event.installment.pay": "Registrou pagamento de parcela",
  "event.installment.unpay": "Desfez pagamento de parcela",
  "event.series.create": "Criou pacote de sessões",
  "event.series.update": "Atualizou sessões do pacote",
  "event.series.delete": "Excluiu pacote de sessões",
  "transaction.create": "Criou transação",
  "transaction.update": "Atualizou transação",
  "transaction.delete": "Excluiu transação",
  "category.create": "Criou categoria",
  "category.update": "Atualizou categoria",
  "category.delete": "Excluiu categoria",
  "category.set_default": "Marcou categoria como padrão",
  "anamnesis.update": "Atualizou anamnese de cliente",
  "anamnesis.section.create": "Criou seção da anamnese",
  "anamnesis.section.update": "Renomeou seção da anamnese",
  "anamnesis.section.archive": "Arquivou seção da anamnese",
  "anamnesis.section.restore": "Restaurou seção da anamnese",
  "anamnesis.section.delete": "Excluiu seção da anamnese",
  "anamnesis.section.reorder": "Reordenou seções da anamnese",
  "anamnesis.question.create": "Criou pergunta da anamnese",
  "anamnesis.question.update": "Atualizou pergunta da anamnese",
  "anamnesis.question.archive": "Arquivou pergunta da anamnese",
  "anamnesis.question.restore": "Restaurou pergunta da anamnese",
  "anamnesis.question.delete": "Excluiu pergunta da anamnese",
  "anamnesis.question.reorder": "Reordenou perguntas da anamnese",
  "anamnesis.term.update": "Atualizou termo de responsabilidade",
  "anamnesis.template.seed": "Aplicou o modelo sugerido de anamnese",
  "organization.update": "Atualizou empresa",
  "organization.import": "Importou dados da empresa",
  "member.role.update": "Alterou cargo de membro",
  "member.remove": "Removeu membro",
  "member.leave": "Saiu da empresa",
  "invitation.create": "Convidou membro",
  "invitation.cancel": "Cancelou convite",
}

export function getAuditActionLabel(action: string): string {
  if (action in auditActionLabels) {
    return auditActionLabels[action as AuditAction]
  }

  return action
}

/**
 * How much an action can break. Derived from the action, never chosen by
 * whoever performs it, so the level of an entry is a function of its
 * `action` and no column is needed to filter on it.
 */
export const auditLevels = ["low", "medium", "high"] as const

export type AuditLevel = (typeof auditLevels)[number]

export const auditLevelLabels: Record<AuditLevel, string> = {
  low: "Baixo",
  medium: "Médio",
  high: "Alto",
}

// low: ordinary creates and edits. medium: reversible, but changes state
// or money. high: does not come back, or touches money, configuration
// or membership.
export const auditActionLevels: Record<AuditAction, AuditLevel> = {
  "customer.create": "low",
  "customer.update": "low",
  "customer.delete": "high",
  "customer.history.create": "low",
  "customer.history.update": "low",
  "customer.history.delete": "high",
  "customer.document.create": "low",
  "customer.document.update": "low",
  "customer.document.delete": "high",
  "customer.payment.create": "low",
  "customer.payment.delete": "high",
  "event.create": "low",
  "event.update": "low",
  "event.delete": "high",
  "event.cancel": "medium",
  "event.uncancel": "medium",
  "event.confirm": "low",
  "event.unconfirm": "medium",
  "event.payment.create": "low",
  "event.payment.delete": "high",
  "event.installments.create": "low",
  "event.installment.pending.create": "low",
  "event.installment.update": "medium",
  "event.installment.delete": "high",
  "event.installment.pay": "low",
  "event.installment.unpay": "medium",
  "event.series.create": "low",
  // One edit reaching several sessions at once, and often their price.
  "event.series.update": "medium",
  "event.series.delete": "high",
  "transaction.create": "low",
  "transaction.update": "medium",
  "transaction.delete": "high",
  "category.create": "low",
  "category.update": "low",
  "category.delete": "high",
  "category.set_default": "high",
  "anamnesis.update": "low",
  "anamnesis.section.create": "low",
  "anamnesis.section.update": "low",
  "anamnesis.section.archive": "medium",
  "anamnesis.section.restore": "medium",
  "anamnesis.section.delete": "high",
  "anamnesis.section.reorder": "low",
  "anamnesis.question.create": "low",
  "anamnesis.question.update": "low",
  "anamnesis.question.archive": "medium",
  "anamnesis.question.restore": "medium",
  "anamnesis.question.delete": "high",
  "anamnesis.question.reorder": "low",
  "anamnesis.term.update": "low",
  "anamnesis.template.seed": "high",
  "organization.update": "medium",
  "organization.import": "high",
  "member.role.update": "high",
  "member.remove": "high",
  "member.leave": "high",
  "invitation.create": "low",
  "invitation.cancel": "medium",
}

/** An action the map does not know is treated as ordinary. */
export function getAuditActionLevel(action: string): AuditLevel {
  if (action in auditActionLevels) {
    return auditActionLevels[action as AuditAction]
  }

  return "low"
}

/** Every action at `level` or above, for a `where action in (...)`. */
export function getAuditActionsAtLevel(level: AuditLevel): AuditAction[] {
  const floor = auditLevels.indexOf(level)

  return auditActions.filter(
    (action) => auditLevels.indexOf(auditActionLevels[action]) >= floor
  )
}

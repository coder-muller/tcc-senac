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
  "event.create",
  "event.update",
  "event.delete",
  "event.cancel",
  "event.uncancel",
  "event.payment.create",
  "event.payment.delete",
  "event.installments.create",
  "event.installment.pending.create",
  "event.installment.update",
  "event.installment.delete",
  "event.installment.pay",
  "event.installment.unpay",
  "transaction.create",
  "transaction.update",
  "transaction.delete",
  "category.create",
  "category.update",
  "category.delete",
  "category.set_default",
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
  "event.payment.create": "Registrou pagamento de evento",
  "event.payment.delete": "Removeu pagamento de evento",
  "event.installments.create": "Criou parcelamento de evento",
  "event.installment.pending.create": "Registrou pagamento em aberto de evento",
  "event.installment.update": "Atualizou parcela",
  "event.installment.delete": "Excluiu parcela",
  "event.installment.pay": "Registrou pagamento de parcela",
  "event.installment.unpay": "Desfez pagamento de parcela",
  "transaction.create": "Criou transação",
  "transaction.update": "Atualizou transação",
  "transaction.delete": "Excluiu transação",
  "category.create": "Criou categoria",
  "category.update": "Atualizou categoria",
  "category.delete": "Excluiu categoria",
  "category.set_default": "Marcou categoria como padrão",
  "organization.update": "Atualizou organização",
  "organization.import": "Importou dados da organização",
  "member.role.update": "Alterou cargo de membro",
  "member.remove": "Removeu membro",
  "member.leave": "Saiu da organização",
  "invitation.create": "Convidou membro",
  "invitation.cancel": "Cancelou convite",
}

export function getAuditActionLabel(action: string): string {
  if (action in auditActionLabels) {
    return auditActionLabels[action as AuditAction]
  }

  return action
}

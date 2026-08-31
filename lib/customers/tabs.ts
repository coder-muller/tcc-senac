export const customerTabs = [
  "agenda",
  "installments",
  "history",
  "documents",
] as const

export type CustomerTab = (typeof customerTabs)[number]

export const enabledCustomerTabs = customerTabs

export type EnabledCustomerTab = CustomerTab

export const DEFAULT_CUSTOMER_TAB: EnabledCustomerTab = "agenda"

export const customerTabLabels: Record<CustomerTab, string> = {
  agenda: "Agenda",
  installments: "Parcelas",
  history: "Histórico",
  documents: "Documentos",
}

export function isCustomerTab(value: string): value is CustomerTab {
  return customerTabs.includes(value as CustomerTab)
}

export function isEnabledCustomerTab(
  value: string
): value is EnabledCustomerTab {
  return enabledCustomerTabs.includes(value as EnabledCustomerTab)
}

export function parseCustomerTab(value: string | null): EnabledCustomerTab {
  if (value && isEnabledCustomerTab(value)) {
    return value
  }

  return DEFAULT_CUSTOMER_TAB
}

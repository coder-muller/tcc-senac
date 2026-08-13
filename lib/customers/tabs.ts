export const customerTabs = [
  "profile",
  "agenda",
  "history",
  "documents",
] as const

export type CustomerTab = (typeof customerTabs)[number]

export const DEFAULT_CUSTOMER_TAB: EnabledCustomerTab = "profile"

export const enabledCustomerTabs = ["profile", "agenda"] as const

export type EnabledCustomerTab = (typeof enabledCustomerTabs)[number]

export const customerTabLabels: Record<CustomerTab, string> = {
  profile: "Dados",
  agenda: "Agenda",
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

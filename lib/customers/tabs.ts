export const customerTabs = [
  "agenda",
  "history",
  "odontogram",
  "documents",
] as const

export type CustomerTab = (typeof customerTabs)[number]

export const DEFAULT_CUSTOMER_TAB: CustomerTab = "agenda"

export const customerTabLabels: Record<CustomerTab, string> = {
  agenda: "Agenda",
  history: "Histórico",
  odontogram: "Odontograma",
  documents: "Documentos",
}

export function isCustomerTab(value: string): value is CustomerTab {
  return customerTabs.includes(value as CustomerTab)
}

export function visibleCustomerTabs(odontogramEnabled: boolean): CustomerTab[] {
  if (odontogramEnabled) return [...customerTabs]
  return customerTabs.filter((tab) => tab !== "odontogram")
}

export function parseCustomerTab(
  value: string | null,
  odontogramEnabled = false
): CustomerTab {
  if (value && isCustomerTab(value)) {
    if (value === "odontogram" && !odontogramEnabled) {
      return DEFAULT_CUSTOMER_TAB
    }

    return value
  }

  return DEFAULT_CUSTOMER_TAB
}

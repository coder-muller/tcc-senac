export const customerTabs = [
  "agenda",
  "installments",
  "history",
  "documents",
  "anamnesis",
] as const

export type CustomerTab = (typeof customerTabs)[number]

/** Tabs that every organization always sees, in display order. */
export const baseCustomerTabs: CustomerTab[] = [
  "agenda",
  "installments",
  "history",
  "documents",
]

export const DEFAULT_CUSTOMER_TAB: CustomerTab = "agenda"

export const customerTabLabels: Record<CustomerTab, string> = {
  agenda: "Agenda",
  installments: "Parcelas",
  history: "Histórico",
  documents: "Documentos",
  anamnesis: "Anamnese",
}

export function isCustomerTab(value: string): value is CustomerTab {
  return customerTabs.includes(value as CustomerTab)
}

export function resolveCustomerTabs(options: {
  anamnesisEnabled: boolean
}): CustomerTab[] {
  return options.anamnesisEnabled
    ? [...baseCustomerTabs, "anamnesis"]
    : baseCustomerTabs
}

export function parseCustomerTab(
  value: string | null,
  availableTabs: CustomerTab[] = baseCustomerTabs
): CustomerTab {
  if (value && isCustomerTab(value) && availableTabs.includes(value)) {
    return value
  }

  return DEFAULT_CUSTOMER_TAB
}

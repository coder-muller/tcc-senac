export const customerSections = [
  "agenda",
  "payments",
  "history",
  "documents",
  "anamnesis",
] as const

export type CustomerSection = (typeof customerSections)[number]

/** Sections that every organization always sees, in display order. */
export const baseCustomerSections: CustomerSection[] = [
  "agenda",
  "payments",
  "history",
  "documents",
]

export const DEFAULT_CUSTOMER_SECTION: CustomerSection = "agenda"

export const customerSectionLabels: Record<CustomerSection, string> = {
  agenda: "Agenda",
  payments: "Pagamentos",
  history: "Histórico",
  documents: "Documentos",
  anamnesis: "Anamnese",
}

export function isCustomerSection(value: string): value is CustomerSection {
  return customerSections.includes(value as CustomerSection)
}

export function customerSectionHref(
  customerId: string,
  section: CustomerSection
) {
  return `/customers/${customerId}/${section}`
}

export function resolveCustomerSections(options: {
  anamnesisEnabled: boolean
}): CustomerSection[] {
  return options.anamnesisEnabled
    ? [...baseCustomerSections, "anamnesis"]
    : baseCustomerSections
}

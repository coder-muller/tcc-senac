import { rowSelectionFeature, tableFeatures } from "@tanstack/react-table"

// Only the behavior this table needs; the rest is tree-shaken away.
export const customersTableFeatures = tableFeatures({ rowSelectionFeature })

export type CustomersTableFeatures = typeof customersTableFeatures

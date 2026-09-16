import { rowSelectionFeature, tableFeatures } from "@tanstack/react-table"

// Only the behavior the customer lists need; the rest is tree-shaken away.
export const listTableFeatures = tableFeatures({ rowSelectionFeature })

export type ListTableFeatures = typeof listTableFeatures

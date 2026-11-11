import type {
  CustomerDocumentFilter,
  OrganizationStorageSort,
} from "@/server/documents/document-schema"

export const organizationStorageKeys = {
  all: ["organization-storage"] as const,
  list: (params: {
    search: string
    type: CustomerDocumentFilter
    sort: OrganizationStorageSort
    limit: number
  }) => ["organization-storage", "list", params] as const,
}

export const organizationStorageKeys = {
  all: ["organization-storage"] as const,
  list: (page: number) => ["organization-storage", "list", page] as const,
}

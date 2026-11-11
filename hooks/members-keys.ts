import type {
  MemberRoleFilter,
  MemberSort,
} from "@/server/organizations/organization-schema"

/** Own module so callers outside the members page don't pull its import graph. */
export const membersKeys = {
  all: ["members"] as const,
  lists: () => ["members", "list"] as const,
  list: (params: {
    search: string
    roles: MemberRoleFilter[]
    sort: MemberSort
    page: number
    limit: number
  }) => ["members", "list", params] as const,
}

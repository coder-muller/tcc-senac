import { roleCan } from "@/lib/auth/role-can"

import type { SearchGroupKey } from "./search-schema"
import { searchGroupKeys } from "./search-schema"

/**
 * Resolving the member once and answering locally keeps a keystroke to seven
 * queries; asking `auth.api.hasPermission` per group would add a round trip
 * for each one, against the same access-control definitions.
 *
 * History and documents ride on customer read: they are customer records
 * viewed from another angle, and that is how their own loaders gate them.
 * Members are visible to anyone in the organization, as on the members page.
 */
export function visibleSearchGroups(role: string): SearchGroupKey[] {
  return searchGroupKeys.filter((key) => {
    switch (key) {
      case "customers":
      case "history":
      case "documents":
        return roleCan(role, { customer: ["read"] })
      case "events":
        return roleCan(role, { event: ["read"] })
      case "transactions":
        return roleCan(role, { transaction: ["read"] })
      case "categories":
        return roleCan(role, { category: ["read"] })
      case "members":
        return true
    }
  })
}

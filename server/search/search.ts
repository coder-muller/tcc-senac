"use server"

import { getActiveMemberContext } from "@/server/organizations/get-active-member"

import { visibleSearchGroups } from "./search-access"
import {
  searchCategories,
  searchCustomers,
  searchDocuments,
  searchEvents,
  searchHistory,
  searchMembers,
  searchTransactions,
  type SearchQueryArgs,
} from "./search-queries"
import {
  SEARCH_GROUP_PREVIEW,
  SEARCH_PAGE_SIZE,
  searchEverythingSchema,
  searchGroupSchema,
  type SearchEverythingInput,
  type SearchGroupInput,
  type SearchGroupKey,
  type SearchGroupResult,
} from "./search-schema"

const RUNNERS: Record<
  SearchGroupKey,
  (args: SearchQueryArgs) => Promise<SearchGroupResult>
> = {
  customers: searchCustomers,
  events: searchEvents,
  transactions: searchTransactions,
  history: searchHistory,
  documents: searchDocuments,
  categories: searchCategories,
  members: searchMembers,
}

export type SearchEverythingResult = {
  groups: SearchGroupResult[]
}

/**
 * One pass over every group the member may read, five rows each. Groups that
 * matched nothing are dropped here rather than in the palette, so an empty
 * result is one the caller can trust.
 */
export async function searchEverything(
  input: SearchEverythingInput
): Promise<SearchEverythingResult | { error: string }> {
  const parsed = searchEverythingSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Busca inválida" }
  }

  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const args = {
    organizationId: context.data.organizationId,
    term: parsed.data.term,
    limit: SEARCH_GROUP_PREVIEW,
    offset: 0,
  }

  const groups = await Promise.all(
    visibleSearchGroups(context.data.member.role).map((key) =>
      RUNNERS[key](args)
    )
  )

  return { groups: groups.filter((group) => group.total > 0) }
}

/** The second screen: one group, twenty at a time. */
export async function searchGroup(
  input: SearchGroupInput
): Promise<SearchGroupResult | { error: string }> {
  const parsed = searchGroupSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Busca inválida" }
  }

  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const { term, group, page } = parsed.data

  if (!visibleSearchGroups(context.data.member.role).includes(group)) {
    return { error: "Você não tem permissão para ver estes resultados" }
  }

  return RUNNERS[group]({
    organizationId: context.data.organizationId,
    term,
    limit: SEARCH_PAGE_SIZE,
    offset: (page - 1) * SEARCH_PAGE_SIZE,
  })
}

"use client"

import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import { resetActiveOrganizationQueries } from "@/hooks/use-organizations"
import { cancelInvitation } from "@/server/organizations/cancel-invitation"
import { getMembers } from "@/server/organizations/get-members"
import { getOrganizationInvitations } from "@/server/organizations/get-organization-invitations"
import { inviteMember } from "@/server/organizations/invite-member"
import { leaveOrganization } from "@/server/organizations/leave-organization"
import { removeMember } from "@/server/organizations/remove-member"
import { updateMemberRole } from "@/server/organizations/update-member-role"
import type {
  InviteMemberInput,
  MemberRoleFilter,
  MemberSort,
  OrganizationInvitation,
  PaginatedResult,
  UpdateMemberRoleInput,
} from "@/server/organizations/organization-schema"
import {
  memberRoleFilters,
  memberSorts,
} from "@/server/organizations/organization-schema"

const SEARCH_DEBOUNCE_MS = 300

export const PAGE_SIZE = 20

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

export const invitationsKeys = {
  all: ["invitations"] as const,
  list: () => ["invitations", "infinite"] as const,
}

type MembersListParams = {
  q?: string
  roles?: MemberRoleFilter[]
  sort?: MemberSort
  page?: number
}

function flattenPages<T>(
  pages: PaginatedResult<T>[] | undefined
): PaginatedResult<T> | undefined {
  if (!pages || pages.length === 0) return undefined

  return {
    data: pages.flatMap((page) => page.data),
    total: pages[0]?.total ?? 0,
  }
}

function getNextPageParam<T>(
  lastPage: PaginatedResult<T>,
  allPages: PaginatedResult<T>[]
) {
  const loaded = allPages.reduce((sum, page) => sum + page.data.length, 0)
  if (loaded >= lastPage.total) return undefined
  return allPages.length + 1
}

function parsePage(value: string | null): number {
  const page = Number(value)
  if (!Number.isInteger(page) || page < 1) return 1
  return page
}

function parseSearch(value: string | null): string {
  return value?.trim() ?? ""
}

function canonicalRoles(roles: MemberRoleFilter[]): MemberRoleFilter[] {
  const selected = new Set(roles)
  return memberRoleFilters.filter((role) => selected.has(role))
}

function parseRoles(value: string | null): MemberRoleFilter[] {
  if (!value) return [...memberRoleFilters]

  const selected = new Set(
    value
      .split(",")
      .map((role) => memberRoleFilters.find((filter) => filter === role))
      .filter((role): role is MemberRoleFilter => role !== undefined)
  )
  const roles = memberRoleFilters.filter((role) => selected.has(role))
  return roles.length > 0 ? roles : [...memberRoleFilters]
}

function rolesParam(roles: MemberRoleFilter[]): string | null {
  const canonical = canonicalRoles(roles)
  if (canonical.length === 0 || canonical.length === memberRoleFilters.length) {
    return null
  }
  return canonical.join(",")
}

function parseSort(value: string | null): MemberSort {
  const sort = memberSorts.find((option) => option === value)
  return sort ?? "name"
}

export function useMembers() {
  const queryClient = useQueryClient()
  const searchParams = useSearchParams()

  const limit = PAGE_SIZE
  const search = parseSearch(searchParams.get("q"))
  const roles = parseRoles(searchParams.get("roles"))
  const sort = parseSort(searchParams.get("sort"))
  const page = parsePage(searchParams.get("page"))

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  // The History API skips the RSC round trip: `useSearchParams` picks the
  // change up at once and the query refetches while the previous rows stay
  // on screen. Paging earns a history entry; search, filter and sort only
  // rewrite the current one.
  function replaceListParams(
    next: MembersListParams,
    { push = Object.keys(next).every((key) => key === "page") } = {}
  ) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextRoles = next.roles !== undefined ? next.roles : roles
    const nextSort = next.sort !== undefined ? next.sort : sort
    const nextPage = next.page !== undefined ? next.page : page

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    const nextRolesValue = rolesParam(nextRoles)
    if (nextRolesValue) params.set("roles", nextRolesValue)
    else params.delete("roles")

    if (nextSort !== "name") params.set("sort", nextSort)
    else params.delete("sort")

    if (nextPage > 1) params.set("page", String(nextPage))
    else params.delete("page")

    const url = new URL(window.location.href)
    url.search = params.toString()

    if (push) {
      window.history.pushState(null, "", url)
    } else {
      window.history.replaceState(null, "", url)
    }
  }

  const replaceListParamsRef = useRef(replaceListParams)

  useEffect(() => {
    replaceListParamsRef.current = replaceListParams
  })

  useEffect(() => {
    if (searchInput === search) return

    if (searchInput === "") {
      replaceListParams({ q: "", page: 1 })
      return
    }

    const timeoutId = window.setTimeout(() => {
      // Through the ref: a filter or sort picked while the timer ran must
      // not be undone by the snapshot this effect closed over.
      replaceListParamsRef.current({ q: searchInput.trim(), page: 1 })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
    // Only react to searchInput. When `search` changes from the URL, render
    // sync updates searchInput; including `search` here would push the stale
    // input back into the URL on back/forward navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce only on searchInput
  }, [searchInput])

  const {
    data: members,
    isLoading: isLoadingMembers,
    isFetching: isFetchingMembers,
    isPlaceholderData: isPlaceholderMembers,
    error: errorMembers,
    refetch: refetchMembers,
  } = useQuery({
    queryKey: membersKeys.list({ search, roles, sort, page, limit }),
    queryFn: async () => {
      const response = await getMembers({
        search,
        roles,
        sort,
        page,
        limit,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
    placeholderData: keepPreviousData,
  })

  function invalidateMembers() {
    queryClient.invalidateQueries({ queryKey: membersKeys.all })
  }

  function handleSearchChange(value: string) {
    setSearchInput(value)
  }

  function handleRolesChange(value: MemberRoleFilter[]) {
    replaceListParams({ roles: value, page: 1 })
  }

  function handleSortChange(value: MemberSort) {
    replaceListParams({ sort: value, page: 1 })
  }

  // Sort is a preference, not a filter; clearing leaves it alone.
  function clearListFilters() {
    replaceListParams({ q: "", roles: [...memberRoleFilters], page: 1 })
  }

  function handlePageChange(nextPage: number) {
    replaceListParams({ page: nextPage })
  }

  const updateMemberRoleMutation = useMutation({
    mutationFn: async (input: UpdateMemberRoleInput) => {
      const response = await updateMemberRole(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateMembers,
  })

  const removeMembersMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      for (const memberId of ids) {
        const response = await removeMember({ memberId })

        if ("error" in response) {
          throw new Error(response.error)
        }
      }
    },
    onSettled: invalidateMembers,
  })

  const leaveOrganizationMutation = useMutation({
    mutationFn: async () => {
      const response = await leaveOrganization()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: async (data) => {
      await resetActiveOrganizationQueries(
        queryClient,
        data.nextOrganizationId ?? undefined
      )
    },
  })

  const total = members?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))
  // Placeholder rows carry the previous query's total; clamping on it
  // would rewrite a URL the user just restored with Back.
  const isPageOutOfRange =
    members != null && !isPlaceholderMembers && page > totalPages

  useEffect(() => {
    if (isLoadingMembers || !isPageOutOfRange) return
    replaceListParams({ page: totalPages }, { push: false })
    // replaceListParams is derived from the current URL; omit to avoid loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clamp only when page/totalPages change
  }, [isLoadingMembers, isPageOutOfRange, totalPages])

  return {
    members,
    isLoadingMembers: isLoadingMembers || isPageOutOfRange,
    isFetchingMembers: isFetchingMembers || isPageOutOfRange,
    isPlaceholderMembers,
    errorMembers,
    refetchMembers,

    updateMemberRoleMutation,
    removeMembersMutation,
    leaveOrganizationMutation,

    handlePageChange,
    handleSearchChange,
    handleRolesChange,
    handleSortChange,
    clearListFilters,

    page,
    limit,
    search,
    searchInput,
    roles,
    sort,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  }
}

export function useInvitations(options?: { enabled?: boolean }) {
  const queryClient = useQueryClient()
  const enabled = options?.enabled ?? true

  const {
    data,
    isLoading: isLoadingInvitations,
    isFetching: isFetchingInvitations,
    isFetchingNextPage: isFetchingNextInvitationsPage,
    isFetchNextPageError: isFetchNextInvitationsPageError,
    error: errorInvitations,
    refetch: refetchInvitations,
    fetchNextPage: fetchNextInvitationsPage,
    hasNextPage: hasNextInvitationsPage,
  } = useInfiniteQuery({
    queryKey: invitationsKeys.list(),
    queryFn: async ({ pageParam }) => {
      const response = await getOrganizationInvitations({
        page: pageParam,
        limit: PAGE_SIZE,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
    initialPageParam: 1,
    getNextPageParam,
    enabled,
  })

  const invitations: PaginatedResult<OrganizationInvitation> | undefined =
    flattenPages(data?.pages)

  function invalidateInvitations() {
    queryClient.invalidateQueries({ queryKey: invitationsKeys.all })
  }

  const inviteMemberMutation = useMutation({
    mutationFn: async (input: InviteMemberInput) => {
      const response = await inviteMember(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateInvitations,
  })

  const cancelInvitationMutation = useMutation({
    mutationFn: async (input: { invitationId: string }) => {
      const response = await cancelInvitation(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateInvitations,
  })

  return {
    invitations,
    isLoadingInvitations,
    isFetchingInvitations,
    isFetchingNextInvitationsPage,
    errorInvitations: isFetchNextInvitationsPageError ? null : errorInvitations,
    refetchInvitations,
    fetchNextInvitationsPage,
    hasNextInvitationsPage: hasNextInvitationsPage ?? false,

    inviteMemberMutation,
    cancelInvitationMutation,
  }
}

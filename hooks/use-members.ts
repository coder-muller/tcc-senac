"use client"

import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { useInfiniteList } from "@/hooks/use-infinite-list"
import { resetActiveOrganizationQueries } from "@/hooks/use-organizations"
import { useRowHighlight } from "@/components/protected/list/use-row-highlight"
import { useRowMotion } from "@/components/protected/list/use-row-motion"
import { LIST_PAGE_SIZE, nextPageFromTotal } from "@/lib/list-page"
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
  OrganizationMember,
  PaginatedResult,
  UpdateMemberRoleInput,
} from "@/server/organizations/organization-schema"
import {
  memberRoleFilters,
  memberSorts,
} from "@/server/organizations/organization-schema"

const SEARCH_DEBOUNCE_MS = 300

export const membersKeys = {
  all: ["members"] as const,
  lists: () => ["members", "list"] as const,
  list: (params: {
    search: string
    roles: MemberRoleFilter[]
    sort: MemberSort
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
}

type ListPage<T> = PaginatedResult<T> & { page: number; limit: number }

const selectMembers = (page: ListPage<OrganizationMember>) => page.data
const getMemberId = (member: OrganizationMember) => member.id
const selectInvitations = (page: ListPage<OrganizationInvitation>) => page.data
const getInvitationId = (invitation: OrganizationInvitation) => invitation.id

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

  const search = parseSearch(searchParams.get("q"))
  const roles = parseRoles(searchParams.get("roles"))
  const sort = parseSort(searchParams.get("sort"))
  const filtersKey = JSON.stringify([search, roles, sort])

  const [searchInput, setSearchInput] = useState(search)
  const [prevSearch, setPrevSearch] = useState(search)

  if (search !== prevSearch) {
    setPrevSearch(search)
    setSearchInput(search)
  }

  // The History API skips the RSC round trip: `useSearchParams` picks the
  // change up at once and the query refetches while the previous rows stay
  // on screen. Search, filter and sort only rewrite the current entry.
  function replaceListParams(next: MembersListParams) {
    const params = new URLSearchParams(searchParams.toString())

    const nextSearch = next.q !== undefined ? next.q : search
    const nextRoles = next.roles !== undefined ? next.roles : roles
    const nextSort = next.sort !== undefined ? next.sort : sort

    if (nextSearch) params.set("q", nextSearch)
    else params.delete("q")

    const nextRolesValue = rolesParam(nextRoles)
    if (nextRolesValue) params.set("roles", nextRolesValue)
    else params.delete("roles")

    if (nextSort !== "name") params.set("sort", nextSort)
    else params.delete("sort")

    // Old links may still carry a page number.
    params.delete("page")

    const url = new URL(window.location.href)
    url.search = params.toString()

    window.history.replaceState(null, "", url)
  }

  const replaceListParamsRef = useRef(replaceListParams)

  useEffect(() => {
    replaceListParamsRef.current = replaceListParams
  })

  useEffect(() => {
    if (searchInput === search) return

    if (searchInput === "") {
      replaceListParams({ q: "" })
      return
    }

    const timeoutId = window.setTimeout(() => {
      // Through the ref: a filter or sort picked while the timer ran must
      // not be undone by the snapshot this effect closed over.
      replaceListParamsRef.current({ q: searchInput.trim() })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
    // Only react to searchInput. When `search` changes from the URL, render
    // sync updates searchInput; including `search` here would push the stale
    // input back into the URL on back/forward navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce only on searchInput
  }, [searchInput])

  const {
    query,
    rows: loadedMembers,
    total,
  } = useInfiniteList({
    queryKey: membersKeys.list({ search, roles, sort }),
    fetchPage: async (page) => {
      const response = await getMembers({
        search,
        roles,
        sort,
        page,
        limit: LIST_PAGE_SIZE,
      })

      return "error" in response
        ? response
        : { ...response, page, limit: LIST_PAGE_SIZE }
    },
    getNextPageParam: nextPageFromTotal,
    select: selectMembers,
    getId: getMemberId,
  })

  const motion = useRowMotion(loadedMembers, getMemberId, filtersKey)

  function invalidateMembers() {
    queryClient.invalidateQueries({ queryKey: membersKeys.all })
  }

  function handleSearchChange(value: string) {
    setSearchInput(value)
  }

  function handleRolesChange(value: MemberRoleFilter[]) {
    replaceListParams({ roles: value })
  }

  function handleSortChange(value: MemberSort) {
    replaceListParams({ sort: value })
  }

  // Sort is a preference, not a filter; clearing leaves it alone.
  function clearListFilters() {
    replaceListParams({ q: "", roles: [...memberRoleFilters] })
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
    // The rows collapse while the refetch below drops them.
    onSuccess: (_data, ids) => motion.exit(ids),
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

  return {
    membersQuery: query,
    // Loaded members, including the ones still collapsing.
    members: motion.rows,
    loadedMembers,
    total,
    motion,
    isLoadingMembers: query.isLoading,
    // A next-page fetch has its own footer; only refetches dim the rows.
    isFetchingMembers: query.isFetching && !query.isFetchingNextPage,
    errorMembers: query.isFetchNextPageError ? null : query.error,
    refetchMembers: query.refetch,

    updateMemberRoleMutation,
    removeMembersMutation,
    leaveOrganizationMutation,

    handleSearchChange,
    handleRolesChange,
    handleSortChange,
    clearListFilters,

    filtersKey,
    search,
    searchInput,
    roles,
    sort,
  }
}

export function useInvitations(options?: {
  enabled?: boolean
  /** Whether the invite dialog is open, so a created row waits for it. */
  isDialogOpen?: boolean
}) {
  const queryClient = useQueryClient()
  const enabled = options?.enabled ?? true
  const isDialogOpen = options?.isDialogOpen ?? false

  const {
    query,
    rows: loadedInvitations,
    total,
  } = useInfiniteList({
    queryKey: invitationsKeys.list(),
    fetchPage: async (page) => {
      const response = await getOrganizationInvitations({
        page,
        limit: LIST_PAGE_SIZE,
      })

      return "error" in response
        ? response
        : { ...response, page, limit: LIST_PAGE_SIZE }
    },
    getNextPageParam: nextPageFromTotal,
    select: selectInvitations,
    getId: getInvitationId,
    enabled,
  })

  const motion = useRowMotion(loadedInvitations, getInvitationId, "invitations")
  const { highlight, onOpenChangeComplete, rowClassName } = useRowHighlight(
    loadedInvitations,
    getInvitationId,
    "invitations",
    isDialogOpen,
    motion.enter
  )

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
    onSuccess: (data) => {
      highlight(data.invitationId)
      invalidateInvitations()
    },
  })

  const cancelInvitationMutation = useMutation({
    mutationFn: async (input: { invitationId: string }) => {
      const response = await cancelInvitation(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: (_data, { invitationId }) => {
      motion.exit([invitationId])
      invalidateInvitations()
    },
  })

  return {
    invitationsQuery: query,
    invitations: motion.rows,
    total,
    motion,
    onOpenChangeComplete,
    rowClassName,
    isLoadingInvitations: query.isLoading,
    isFetchingInvitations: query.isFetching && !query.isFetchingNextPage,
    errorInvitations: query.isFetchNextPageError ? null : query.error,
    refetchInvitations: query.refetch,

    inviteMemberMutation,
    cancelInvitationMutation,
  }
}

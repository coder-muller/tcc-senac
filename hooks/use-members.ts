"use client"

import {
  useInfiniteQuery,
  useMutation,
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
  OrganizationInvitation,
  OrganizationMember,
  PaginatedResult,
  UpdateMemberRoleInput,
} from "@/server/organizations/organization-schema"

export const PAGE_SIZE = 20

export const membersKeys = {
  all: ["members"] as const,
  list: () => ["members", "infinite"] as const,
}

export const invitationsKeys = {
  all: ["invitations"] as const,
  list: () => ["invitations", "infinite"] as const,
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

export function useMembers() {
  const queryClient = useQueryClient()

  const {
    data,
    isLoading: isLoadingMembers,
    isFetching: isFetchingMembers,
    isFetchingNextPage: isFetchingNextMembersPage,
    isFetchNextPageError: isFetchNextMembersPageError,
    error: errorMembers,
    refetch: refetchMembers,
    fetchNextPage: fetchNextMembersPage,
    hasNextPage: hasNextMembersPage,
  } = useInfiniteQuery({
    queryKey: membersKeys.list(),
    queryFn: async ({ pageParam }) => {
      const response = await getMembers({ page: pageParam, limit: PAGE_SIZE })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
    initialPageParam: 1,
    getNextPageParam,
  })

  const members: PaginatedResult<OrganizationMember> | undefined = flattenPages(
    data?.pages
  )

  function invalidateMembers() {
    queryClient.invalidateQueries({ queryKey: membersKeys.all })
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

  const removeMemberMutation = useMutation({
    mutationFn: async (input: { memberId: string }) => {
      const response = await removeMember(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateMembers,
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
    members,
    isLoadingMembers,
    isFetchingMembers,
    isFetchingNextMembersPage,
    errorMembers: isFetchNextMembersPageError ? null : errorMembers,
    refetchMembers,
    fetchNextMembersPage,
    hasNextMembersPage: hasNextMembersPage ?? false,

    updateMemberRoleMutation,
    removeMemberMutation,
    leaveOrganizationMutation,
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

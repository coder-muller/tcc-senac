"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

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
  UpdateMemberRoleInput,
} from "@/server/organizations/organization-schema"

export const membersKeys = {
  all: ["members"] as const,
  list: (params: { search: string; page: number; limit: number }) =>
    ["members", params] as const,
}

export const invitationsKeys = {
  all: ["invitations"] as const,
  list: (params: { search: string; page: number; limit: number }) =>
    ["invitations", params] as const,
}

export function useMembers() {
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [search, setSearch] = useState("")

  const {
    data: members,
    isLoading: isLoadingMembers,
    isFetching: isFetchingMembers,
    error: errorMembers,
    refetch: refetchMembers,
  } = useQuery({
    queryKey: membersKeys.list({ search, page, limit }),
    queryFn: async () => {
      const response = await getMembers({ search, page, limit })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
  })

  function handleSearchChange(value: string) {
    setSearch(value)
    setPage(1)
  }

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
    onSuccess: async () => {
      await resetActiveOrganizationQueries(queryClient)
    },
  })

  const total = members?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))

  return {
    members,
    isLoadingMembers,
    isFetchingMembers,
    errorMembers,
    refetchMembers,

    updateMemberRoleMutation,
    removeMemberMutation,
    leaveOrganizationMutation,

    handlePageChange: setPage,
    handleSearchChange,

    page,
    limit,
    search,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  }
}

export function useInvitations(options?: { enabled?: boolean }) {
  const queryClient = useQueryClient()
  const enabled = options?.enabled ?? true

  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [search] = useState("")

  const {
    data: invitations,
    isLoading: isLoadingInvitations,
    isFetching: isFetchingInvitations,
    error: errorInvitations,
    refetch: refetchInvitations,
  } = useQuery({
    queryKey: invitationsKeys.list({ search, page, limit }),
    queryFn: async () => {
      const response = await getOrganizationInvitations({
        search,
        page,
        limit,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response
    },
    enabled,
  })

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

  const total = invitations?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))

  return {
    invitations,
    isLoadingInvitations,
    isFetchingInvitations,
    errorInvitations,
    refetchInvitations,

    inviteMemberMutation,
    cancelInvitationMutation,

    handlePageChange: setPage,

    page,
    limit,
    search,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  }
}

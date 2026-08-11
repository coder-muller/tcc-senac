"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { acceptInvitation } from "@/server/organizations/accept-invitation"
import { createOrganization } from "@/server/organizations/create-organization"
import { getPendingInvitations } from "@/server/organizations/get-pending-invitations"
import { setActiveOrganization } from "@/server/organizations/set-active-organization"
import type {
  CreateOrganizationInput,
  PendingInvitation,
} from "@/server/organizations/organization-schema"

const organizationKeys = {
  invitations: ["organizations", "invitations"] as const,
}

function isOrganizationCatalogQuery(queryKey: readonly unknown[]) {
  return queryKey[0] !== "organizations"
}

export async function resetActiveOrganizationQueries(
  queryClient: ReturnType<typeof useQueryClient>
) {
  await queryClient.resetQueries({
    predicate: (query) => isOrganizationCatalogQuery(query.queryKey),
  })
}

export function usePendingInvitations(initialData?: PendingInvitation[]) {
  return useQuery({
    queryKey: organizationKeys.invitations,
    queryFn: async () => {
      const response = await getPendingInvitations()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    initialData,
  })
}

export function useCreateOrganization() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: CreateOrganizationInput) => {
      const response = await createOrganization(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: async () => {
      await resetActiveOrganizationQueries(queryClient)
    },
  })
}

export function useAcceptInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: { invitationId: string }) => {
      const response = await acceptInvitation(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: organizationKeys.invitations })
      await resetActiveOrganizationQueries(queryClient)
    },
  })
}

export function useSetActiveOrganization() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: { organizationId: string }) => {
      const response = await setActiveOrganization(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: async () => {
      await resetActiveOrganizationQueries(queryClient)
    },
  })
}

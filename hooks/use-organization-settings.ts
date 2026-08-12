"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { resetActiveOrganizationQueries } from "@/hooks/use-organizations"
import { deleteOrganization } from "@/server/organizations/delete-organization"
import { getMyOrganization } from "@/server/organizations/get-my-organization"
import { getOrganizationPermissions } from "@/server/organizations/get-organization-permissions"
import { updateOrganization } from "@/server/organizations/update-organization"

import type { UpdateOrganizationInput } from "@/server/organizations/organization-schema"

export const organizationSettingsKeys = {
  organization: ["organization-settings", "organization"] as const,
  permissions: ["organization-settings", "permissions"] as const,
}

export function useMyOrganization() {
  return useQuery({
    queryKey: organizationSettingsKeys.organization,
    queryFn: async () => {
      const response = await getMyOrganization()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })
}

export function useOrganizationPermissions() {
  return useQuery({
    queryKey: organizationSettingsKeys.permissions,
    queryFn: async () => {
      const response = await getOrganizationPermissions()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })
}

export function useUpdateOrganization() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: UpdateOrganizationInput) => {
      const response = await updateOrganization(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: organizationSettingsKeys.organization,
      })
    },
  })
}

export function useDeleteOrganization() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const response = await deleteOrganization()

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

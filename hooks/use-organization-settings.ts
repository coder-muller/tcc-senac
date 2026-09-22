"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { eventsKeys } from "@/hooks/use-events"
import { deleteOrganization } from "@/server/organizations/delete-organization"
import { getMyOrganization } from "@/server/organizations/get-my-organization"
import { getOrganizationPermissions } from "@/server/organizations/get-organization-permissions"
import { getOrganizationSettings } from "@/server/organizations/get-organization-settings"
import { updateOrganization } from "@/server/organizations/update-organization"
import { updateOrganizationSettings } from "@/server/organizations/update-organization-settings"

import type {
  DeleteOrganizationInput,
  OrganizationSettingsDetails,
  UpdateOrganizationInput,
  UpdateOrganizationSettingsInput,
} from "@/server/organizations/organization-schema"

export const organizationSettingsKeys = {
  organization: ["organization-settings", "organization"] as const,
  permissions: ["organization-settings", "permissions"] as const,
  features: ["organization-settings", "features"] as const,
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

export function useOrganizationFeatureSettings(options?: {
  enabled?: boolean
}) {
  return useQuery({
    queryKey: organizationSettingsKeys.features,
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const response = await getOrganizationSettings()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })
}

export function useUpdateOrganizationSettings() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: UpdateOrganizationSettingsInput) => {
      const response = await updateOrganizationSettings(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({
        queryKey: organizationSettingsKeys.features,
      })

      const previous = queryClient.getQueryData<OrganizationSettingsDetails>(
        organizationSettingsKeys.features
      )

      queryClient.setQueryData<OrganizationSettingsDetails>(
        organizationSettingsKeys.features,
        (current) =>
          current
            ? { ...current, ...input }
            : {
                waitingEnabled: input.waitingEnabled ?? false,
                anamnesisEnabled: input.anamnesisEnabled ?? false,
                sessionsEnabled: input.sessionsEnabled ?? false,
                confirmationsEnabled: input.confirmationsEnabled ?? false,
                eventOverlapAllowed: input.eventOverlapAllowed ?? false,
              }
      )

      return { previous }
    },
    onError: (_error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          organizationSettingsKeys.features,
          context.previous
        )
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: organizationSettingsKeys.features,
      })
      void queryClient.invalidateQueries({
        queryKey: eventsKeys.all,
      })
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
    mutationFn: async (input: DeleteOrganizationInput) => {
      const response = await deleteOrganization(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () => {
      queryClient.clear()
    },
  })
}

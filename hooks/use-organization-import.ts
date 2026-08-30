"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { customersKeys } from "@/hooks/use-customers"
import { eventsKeys } from "@/hooks/use-events"
import { organizationSettingsKeys } from "@/hooks/use-organization-settings"
import { transactionsKeys } from "@/hooks/use-transactions"
import {
  getOrganizationImportStatus,
  type OrganizationImportStatus,
} from "@/server/import/get-organization-import-status"
import {
  importOrganization,
  type ImportOrganizationResult,
} from "@/server/import/import-organization"

export const organizationImportKeys = {
  status: ["organization-import", "status"] as const,
}

export function useOrganizationImportStatus(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: organizationImportKeys.status,
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const response = await getOrganizationImportStatus()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })
}

export function useImportOrganization() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: unknown) => {
      const response = await importOrganization(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: organizationImportKeys.status,
      })
      void queryClient.invalidateQueries({
        queryKey: organizationSettingsKeys.organization,
      })
      void queryClient.invalidateQueries({ queryKey: customersKeys.all })
      void queryClient.invalidateQueries({ queryKey: eventsKeys.all })
      void queryClient.invalidateQueries({ queryKey: transactionsKeys.all })
      void queryClient.invalidateQueries({ queryKey: ["reports"] })
    },
  })
}

export type { ImportOrganizationResult, OrganizationImportStatus }

"use client"

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import { acceptInvitation } from "@/server/organizations/accept-invitation"
import { createOrganization } from "@/server/organizations/create-organization"
import { getPendingInvitations } from "@/server/organizations/get-pending-invitations"
import { rejectInvitation } from "@/server/organizations/reject-invitation"
import { setActiveOrganization } from "@/server/organizations/set-active-organization"
import type {
  CreateOrganizationInput,
  PaginatedResult,
  PendingInvitation,
  PendingInvitationCursor,
  PendingInvitationsPage,
} from "@/server/organizations/organization-schema"

export const PENDING_INVITATION_PAGE_SIZE = 5

export const organizationKeys = {
  all: ["organizations"] as const,
  activeId: ["organizations", "activeId"] as const,
  invitations: ["organizations", "invitations"] as const,
  invitationInbox: ["organizations", "invitations", "inbox"] as const,
}

function isOrganizationCatalogQuery(queryKey: readonly unknown[]) {
  return queryKey[0] !== "organizations"
}

function markActiveOrganization(
  queryClient: ReturnType<typeof useQueryClient>,
  organizationId: string
) {
  queryClient.setQueryData(organizationKeys.activeId, organizationId)
}

function getSyncedActiveOrganizationId(
  queryClient: ReturnType<typeof useQueryClient>
) {
  return queryClient.getQueryData<string>(organizationKeys.activeId)
}

function flattenPages(
  pages: PendingInvitationsPage[] | undefined
): PaginatedResult<PendingInvitation> | undefined {
  if (!pages || pages.length === 0) return undefined

  return {
    data: pages.flatMap((page) => page.data),
    total: pages[0]?.total ?? 0,
  }
}

function reviveInvitationCursor(
  cursor: PendingInvitationCursor | null
): PendingInvitationCursor | null {
  if (!cursor) return null

  return {
    ...cursor,
    createdAt: new Date(cursor.createdAt),
  }
}

/** Clears tenant queries after an org switch. Skips if that org was already synced. */
export async function resetActiveOrganizationQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  organizationId?: string
) {
  if (
    organizationId &&
    getSyncedActiveOrganizationId(queryClient) === organizationId
  ) {
    return
  }

  if (organizationId) {
    markActiveOrganization(queryClient, organizationId)
  }

  await queryClient.resetQueries({
    predicate: (query) => isOrganizationCatalogQuery(query.queryKey),
  })
}

export function usePendingInvitations(initialData?: PendingInvitation[]) {
  return useQuery({
    queryKey: organizationKeys.invitations,
    queryFn: async () => {
      const response = await getPendingInvitations({ limit: 100 })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    initialData,
  })
}

export function usePendingInvitationInbox() {
  const {
    data,
    isLoading,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
  } = useInfiniteQuery({
    queryKey: organizationKeys.invitationInbox,
    queryFn: async ({ pageParam }) => {
      const response = await getPendingInvitations(
        pageParam
          ? { cursor: pageParam, limit: PENDING_INVITATION_PAGE_SIZE }
          : { limit: PENDING_INVITATION_PAGE_SIZE }
      )

      if ("error" in response) {
        throw new Error(response.error)
      }

      return {
        ...response,
        nextCursor: reviveInvitationCursor(response.nextCursor),
      }
    },
    initialPageParam: undefined as PendingInvitationCursor | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  })

  return {
    invitations: flattenPages(data?.pages),
    isLoading,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    error: isFetchNextPageError ? null : error,
    refetch,
    fetchNextPage,
    hasNextPage: hasNextPage ?? false,
  }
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
    onSuccess: async (organization) => {
      await resetActiveOrganizationQueries(queryClient, organization.id)
    },
  })
}

type AcceptInvitationInput = {
  invitationId: string
  setActive?: boolean
}

export function useAcceptInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: AcceptInvitationInput) => {
      const response = await acceptInvitation(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: async (data, input) => {
      await queryClient.invalidateQueries({
        queryKey: organizationKeys.invitations,
      })

      if (input.setActive === false) {
        return
      }

      await resetActiveOrganizationQueries(queryClient, data.organizationId)
    },
  })
}

export function useRejectInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: { invitationId: string }) => {
      const response = await rejectInvitation(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: organizationKeys.invitations,
      })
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
    onSuccess: async (data) => {
      await resetActiveOrganizationQueries(queryClient, data.organizationId)
    },
  })
}

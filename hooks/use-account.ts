"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"

import type {
  AccountSession,
  RevokeSessionInput,
  UpdateUserInput,
} from "@/server/account/account-schema"
import { deleteAccount } from "@/server/account/delete-account"
import { getSessions } from "@/server/account/get-sessions"
import { revokeSession } from "@/server/account/revoke-session"
import { updateUser } from "@/server/account/update-user"

export const accountKeys = {
  all: ["account"] as const,
  sessions: ["account", "sessions"] as const,
}

async function fetchSessions(): Promise<AccountSession[]> {
  const response = await getSessions()

  if ("error" in response) {
    throw new Error(response.error)
  }

  return response.data
}

export function useAccount() {
  const queryClient = useQueryClient()
  const router = useRouter()

  const sessionsQuery = useQuery({
    queryKey: accountKeys.sessions,
    queryFn: fetchSessions,
  })

  const updateUserMutation = useMutation({
    mutationFn: async (input: UpdateUserInput) => {
      const response = await updateUser(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () => {
      router.refresh()
    },
  })

  const revokeSessionMutation = useMutation({
    mutationFn: async (input: RevokeSessionInput) => {
      const response = await revokeSession(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountKeys.sessions })
    },
  })

  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      const response = await deleteAccount()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () => {
      queryClient.clear()
      router.push("/sign-in")
      router.refresh()
    },
  })

  return {
    sessions: sessionsQuery.data ?? [],
    isLoadingSessions: sessionsQuery.isLoading,
    errorSessions: sessionsQuery.error,
    refetchSessions: sessionsQuery.refetch,
    updateUserMutation,
    revokeSessionMutation,
    deleteAccountMutation,
  }
}

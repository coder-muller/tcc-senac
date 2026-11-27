"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"

import type {
  ChangeEmailInput,
  ChangePasswordInput,
  RequestEmailChangeInput,
  SetPasswordInput,
} from "@/lib/auth/credential-schemas"
import type {
  AccountSession,
  LinkedAccount,
  RevokeSessionInput,
  UnlinkAccountInput,
  UpdateUserInput,
} from "@/server/account/account-schema"
import { changeEmail } from "@/server/account/change-email"
import { changePassword } from "@/server/account/change-password"
import { deleteAccount } from "@/server/account/delete-account"
import { getLinkedAccounts } from "@/server/account/get-linked-accounts"
import { getSessions } from "@/server/account/get-sessions"
import { revokeOtherSessions } from "@/server/account/revoke-other-sessions"
import { requestEmailChange } from "@/server/account/request-email-change"
import { revokeSession } from "@/server/account/revoke-session"
import { setPassword } from "@/server/account/set-password"
import { unlinkAccount } from "@/server/account/unlink-account"
import { updateUser } from "@/server/account/update-user"

export const accountKeys = {
  all: ["account"] as const,
  sessions: ["account", "sessions"] as const,
  linkedAccounts: ["account", "linked-accounts"] as const,
}

async function fetchSessions(): Promise<AccountSession[]> {
  const response = await getSessions()

  if ("error" in response) {
    throw new Error(response.error)
  }

  return response.data
}

async function fetchLinkedAccounts(): Promise<LinkedAccount[]> {
  const response = await getLinkedAccounts()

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

  const linkedAccountsQuery = useQuery({
    queryKey: accountKeys.linkedAccounts,
    queryFn: fetchLinkedAccounts,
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

  const unlinkAccountMutation = useMutation({
    mutationFn: async (input: UnlinkAccountInput) => {
      const response = await unlinkAccount(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountKeys.linkedAccounts })
    },
  })

  const revokeOtherSessionsMutation = useMutation({
    mutationFn: async () => {
      const response = await revokeOtherSessions()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountKeys.sessions })
    },
  })

  const setPasswordMutation = useMutation({
    mutationFn: async (input: SetPasswordInput) => {
      const response = await setPassword(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountKeys.linkedAccounts })
    },
  })

  const changePasswordMutation = useMutation({
    mutationFn: async (input: ChangePasswordInput) => {
      const response = await changePassword(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: (_data, input) => {
      if (input.revokeOtherSessions) {
        queryClient.invalidateQueries({ queryKey: accountKeys.sessions })
      }
    },
  })

  const requestEmailChangeMutation = useMutation({
    mutationFn: async (input: RequestEmailChangeInput) => {
      const response = await requestEmailChange(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  const changeEmailMutation = useMutation({
    mutationFn: async (input: ChangeEmailInput) => {
      const response = await changeEmail(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: () => {
      router.refresh()
    },
  })

  const linkedAccounts = linkedAccountsQuery.data ?? []

  return {
    sessions: sessionsQuery.data ?? [],
    isLoadingSessions: sessionsQuery.isLoading,
    errorSessions: sessionsQuery.error,
    refetchSessions: sessionsQuery.refetch,
    linkedAccounts,
    hasPassword: linkedAccounts.some(
      ({ providerId }) => providerId === "credential"
    ),
    isLoadingLinkedAccounts: linkedAccountsQuery.isLoading,
    errorLinkedAccounts: linkedAccountsQuery.error,
    refetchLinkedAccounts: linkedAccountsQuery.refetch,
    updateUserMutation,
    revokeSessionMutation,
    deleteAccountMutation,
    unlinkAccountMutation,
    revokeOtherSessionsMutation,
    setPasswordMutation,
    changePasswordMutation,
    requestEmailChangeMutation,
    changeEmailMutation,
  }
}

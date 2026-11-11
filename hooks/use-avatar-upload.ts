"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { accountKeys } from "@/hooks/use-account"
import { membersKeys } from "@/hooks/members-keys"
import { organizationSettingsKeys } from "@/hooks/organization-settings-keys"
import { isAbortError, putFile } from "@/lib/storage/put-file"
import type {
  AvatarContentType,
  AvatarTarget,
} from "@/lib/storage/avatar-policy"
import { createAvatarUploadUrl } from "@/server/avatars/create-avatar-upload-url"
import { finalizeAvatar } from "@/server/avatars/finalize-avatar"
import { randomizeOrganizationLogo } from "@/server/avatars/randomize-organization-logo"
import { removeAvatar } from "@/server/avatars/remove-avatar"

export type AvatarUploadInput = {
  blob: Blob
  onProgress: (progress: number) => void
  signal: AbortSignal
}

const copy = {
  user: {
    uploaded: "Foto atualizada",
    removed: "Foto removida",
    uploadFailed: "Não foi possível enviar a foto",
    removeFailed: "Não foi possível remover a foto",
  },
  organization: {
    uploaded: "Logo atualizado",
    removed: "Logo removido",
    uploadFailed: "Não foi possível enviar o logo",
    removeFailed: "Não foi possível remover o logo",
  },
} as const

function throwIfAborted(signal: AbortSignal) {
  if (signal.aborted) throw new DOMException("Aborted", "AbortError")
}

function unwrap<T>(response: { data: T } | { error: string }) {
  if ("error" in response) {
    throw new Error(response.error)
  }

  return response.data
}

/**
 * Photo of the user or logo of the organization: upload (signed URL, PUT,
 * finalize), remove and, for organizations, a random logo. Shell avatars are
 * server-rendered, so every success refreshes the route.
 */
export function useAvatarUpload(target: AvatarTarget) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const text = copy[target]

  function onChanged() {
    if (target === "user") {
      void queryClient.invalidateQueries({ queryKey: membersKeys.all })
    }
    void queryClient.invalidateQueries({
      queryKey:
        target === "user"
          ? accountKeys.all
          : organizationSettingsKeys.organization,
    })
    router.refresh()
  }

  const upload = useMutation({
    mutationFn: async ({ blob, onProgress, signal }: AvatarUploadInput) => {
      const contentType = blob.type as AvatarContentType

      throwIfAborted(signal)
      const { url, key } = unwrap(
        await createAvatarUploadUrl({ target, contentType, size: blob.size })
      )
      const extension = contentType === "image/webp" ? "webp" : "jpg"
      const file = new File([blob], `avatar.${extension}`, {
        type: contentType,
      })

      await putFile(url, file, contentType, onProgress, signal)

      throwIfAborted(signal)

      return unwrap(await finalizeAvatar({ target, key })).image
    },
    onSuccess: () => {
      toast.success(text.uploaded)
      onChanged()
    },
    onError: (error) => {
      if (isAbortError(error)) return

      toast.error(text.uploadFailed, { description: error.message })
    },
  })

  const remove = useMutation({
    mutationFn: async () => unwrap(await removeAvatar({ target })).image,
    onSuccess: () => {
      toast.success(text.removed)
      onChanged()
    },
    onError: (error) => {
      toast.error(text.removeFailed, { description: error.message })
    },
  })

  const randomize = useMutation({
    mutationFn: async () => unwrap(await randomizeOrganizationLogo()).logo,
    onSuccess: () => {
      toast.success("Novo logo gerado")
      onChanged()
    },
    onError: (error) => {
      toast.error("Não foi possível gerar o logo", {
        description: error.message,
      })
    },
  })

  return { upload, remove, randomize }
}

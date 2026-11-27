"use client"

import { useCallback } from "react"
import { useRouter } from "next/navigation"

import { DEFAULT_AFTER_SIGN_IN } from "@/components/auth/safe-next"

/** After a successful sign-in: go to `next` and refresh server components. */
export function useFinishSignIn(next: string | null) {
  const router = useRouter()

  return useCallback(() => {
    router.replace(next ?? DEFAULT_AFTER_SIGN_IN)
    router.refresh()
  }, [router, next])
}

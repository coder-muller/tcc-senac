import { redirect } from "next/navigation"

import { DEFAULT_AFTER_SIGN_IN } from "@/components/auth/safe-next"
import { getSession } from "@/lib/auth/session"

/** Auth pages are for guests: a signed-in user goes straight to `next`. */
export async function redirectIfSignedIn(next: string | null) {
  const session = await getSession()

  if (session) {
    redirect(next ?? DEFAULT_AFTER_SIGN_IN)
  }
}

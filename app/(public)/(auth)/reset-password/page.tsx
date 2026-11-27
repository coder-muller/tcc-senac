import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { AuthShell } from "@/components/auth/auth-shell"
import { redirectIfSignedIn } from "@/components/auth/redirect-if-signed-in"
import { ResetPasswordForm } from "@/components/auth/reset-password-form"
import {
  authHref,
  emailParam,
  safeNext,
  type AuthSearchParams,
} from "@/components/auth/safe-next"

export const metadata: Metadata = {
  title: "Redefinir senha",
  robots: { index: false, follow: false },
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<AuthSearchParams>
}) {
  const params = await searchParams
  const next = safeNext(params.next)
  const email = emailParam(params.email)

  await redirectIfSignedIn(next)

  if (!email) {
    redirect(authHref("/forgot-password", { next }))
  }

  return (
    <AuthShell>
      <ResetPasswordForm email={email} next={next} />
    </AuthShell>
  )
}

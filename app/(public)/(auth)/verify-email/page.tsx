import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { AuthEmail, AuthShell } from "@/components/auth/auth-shell"
import { redirectIfSignedIn } from "@/components/auth/redirect-if-signed-in"
import {
  authHref,
  emailParam,
  safeNext,
  type AuthSearchParams,
} from "@/components/auth/safe-next"
import { VerifyEmailForm } from "@/components/auth/verify-email-form"

export const metadata: Metadata = {
  title: "Confirme seu email",
  robots: { index: false, follow: false },
}

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<AuthSearchParams>
}) {
  const params = await searchParams
  const next = safeNext(params.next)
  const email = emailParam(params.email)

  await redirectIfSignedIn(next)

  if (!email) {
    redirect(authHref("/sign-up", { next }))
  }

  return (
    <AuthShell
      title="Confirme seu email"
      description={
        <>
          Enviamos um código de 6 dígitos para <AuthEmail>{email}</AuthEmail>.
        </>
      }
    >
      <VerifyEmailForm email={email} next={next} sent={params.sent === "1"} />
    </AuthShell>
  )
}

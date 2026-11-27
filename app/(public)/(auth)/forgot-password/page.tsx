import type { Metadata } from "next"

import { AuthShell } from "@/components/auth/auth-shell"
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form"
import { redirectIfSignedIn } from "@/components/auth/redirect-if-signed-in"
import {
  emailParam,
  safeNext,
  type AuthSearchParams,
} from "@/components/auth/safe-next"

export const metadata: Metadata = {
  title: "Esqueceu a senha?",
  robots: { index: false, follow: false },
}

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<AuthSearchParams>
}) {
  const params = await searchParams
  const next = safeNext(params.next)

  await redirectIfSignedIn(next)

  return (
    <AuthShell
      title="Esqueceu a senha?"
      description="Informe seu email e enviaremos um código para criar uma nova."
    >
      <ForgotPasswordForm next={next} initialEmail={emailParam(params.email)} />
    </AuthShell>
  )
}

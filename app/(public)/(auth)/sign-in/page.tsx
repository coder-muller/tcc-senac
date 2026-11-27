import type { Metadata } from "next"
import { Suspense } from "react"

import { AuthShell } from "@/components/auth/auth-shell"
import { redirectIfSignedIn } from "@/components/auth/redirect-if-signed-in"
import {
  emailParam,
  safeNext,
  type AuthSearchParams,
} from "@/components/auth/safe-next"
import { SignInErrorToast } from "@/components/auth/sign-in-error-toast"
import { SignInForm } from "@/components/auth/sign-in-form"

export const metadata: Metadata = {
  title: "Entrar",
  description:
    "Entre no Moment com email e senha, um código ou sua conta Google ou GitHub.",
  alternates: { canonical: "/sign-in" },
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<AuthSearchParams>
}) {
  const params = await searchParams
  const next = safeNext(params.next)

  await redirectIfSignedIn(next)

  return (
    <AuthShell
      title="Bem-vindo de volta"
      description="Entre na sua conta para continuar"
    >
      <Suspense fallback={null}>
        <SignInErrorToast />
      </Suspense>
      <SignInForm next={next} initialEmail={emailParam(params.email)} />
    </AuthShell>
  )
}

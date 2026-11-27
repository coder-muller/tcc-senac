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
import { SignUpForm } from "@/components/auth/sign-up-form"

export const metadata: Metadata = {
  title: "Criar conta",
  description: "Crie sua conta no Moment e comece a organizar sua agenda.",
  alternates: { canonical: "/sign-up" },
}

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<AuthSearchParams>
}) {
  const params = await searchParams
  const next = safeNext(params.next)

  await redirectIfSignedIn(next)

  return (
    <AuthShell
      title="Crie sua conta"
      description="Comece a organizar sua agenda em minutos"
    >
      <Suspense fallback={null}>
        <SignInErrorToast title="Não foi possível criar a conta" />
      </Suspense>
      <SignUpForm next={next} initialEmail={emailParam(params.email)} />
    </AuthShell>
  )
}

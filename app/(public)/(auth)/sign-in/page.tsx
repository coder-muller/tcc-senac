import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { redirect } from "next/navigation"

import { SignInErrorToast } from "@/components/auth/sign-in-error-toast"
import { SocialSignInButtons } from "@/components/auth/social-sign-in-buttons"
import { LogoIcon } from "@/components/ui/logo-icon"
import { getSession } from "@/lib/auth/session"

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entre no Moment com sua conta Google ou GitHub.",
  alternates: { canonical: "/sign-in" },
}

export default async function SignInPage() {
  const session = await getSession()

  if (session) {
    redirect("/dashboard")
  }

  return (
    <main className="flex min-h-svh items-center justify-center px-6 py-12">
      <Suspense fallback={null}>
        <SignInErrorToast />
      </Suspense>
      <div className="flex w-full max-w-sm animate-in flex-col gap-8 duration-500 ease-out-strong fade-in slide-in-from-bottom-2 motion-reduce:animate-none">
        <div className="flex flex-col items-center gap-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-md px-1.5 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <LogoIcon className="size-4" />
            <span className="text-xs font-semibold tracking-[0.2em] uppercase">
              Moment
            </span>
          </Link>

          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold tracking-tight">
              Bem-vindo de volta
            </h1>
            <p className="text-sm text-muted-foreground">
              Entre com sua conta para continuar
            </p>
          </div>
        </div>

        <SocialSignInButtons />

        <p className="text-center text-xs leading-relaxed text-pretty text-muted-foreground">
          Ao continuar, você concorda com os termos de uso e a política de
          privacidade do Moment.
        </p>
      </div>
    </main>
  )
}

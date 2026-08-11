import { Suspense } from "react"
import Link from "next/link"
import { redirect } from "next/navigation"

import OAuthButton from "@/components/auth/sign-in/oauth-button"
import { SignInErrorToast } from "@/components/auth/sign-in/sign-in-error-toast"
import { LogoIcon } from "@/components/ui/logo-icon"
import { getSession } from "@/lib/auth/session"

export default async function SignInPage() {
  const session = await getSession()

  if (session) {
    redirect("/dashboard")
  }

  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <Suspense fallback={null}>
        <SignInErrorToast />
      </Suspense>
      <div className="ease-out-quart w-full max-w-sm animate-in space-y-8 duration-500 fade-in slide-in-from-bottom-2 motion-reduce:animate-none">
        <div className="space-y-6 text-center">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <LogoIcon className="size-4 text-foreground" />
            <span className="text-xs font-semibold tracking-[0.2em] uppercase">
              Moment
            </span>
          </Link>

          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">
              Bem-vindo de volta
            </h1>
            <p className="text-sm text-muted-foreground">
              Entre com sua conta para continuar
            </p>
          </div>
        </div>

        <OAuthButton />

        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          Ao continuar, você concorda com os termos de uso e a política de
          privacidade do Moment.
        </p>
      </div>
    </div>
  )
}

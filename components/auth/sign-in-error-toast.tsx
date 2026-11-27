"use client"

import { useEffect } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"

/** Codes the OAuth callback sends back without an `error_description`. */
const ERROR_DESCRIPTIONS: Record<string, string> = {
  // Better Auth sends the literal "account not linked" (spaces).
  account_not_linked:
    "Este email já tem uma conta aguardando confirmação. Entre com um código por email para confirmá-la.",
  "email_doesn't_match":
    "A conta escolhida usa outro email. Use uma com o mesmo email do Moment.",
  account_already_linked_to_different_user:
    "Essa conta já está vinculada a outro usuário.",
  unable_to_link_account: "Não foi possível vincular essa conta.",
  access_denied: "O acesso foi negado no provedor.",
}

/** "account not linked", "account-not-linked" and friends share one key. */
function normalizeError(error: string) {
  return error
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
}

/**
 * Better Auth sends the browser back to `errorCallbackURL` when the provider
 * flow fails off the page, appending `error` and maybe `error_description`.
 */
export function SignInErrorToast({
  title = "Não foi possível entrar",
}: {
  title?: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    const error = searchParams.get("error")
    if (error === null) return

    toast.error(title, {
      // Stable, so Strict Mode does not show it twice.
      id: "sign-in-error",
      description:
        searchParams.get("error_description") ??
        ERROR_DESCRIPTIONS[normalizeError(error)] ??
        "Tente novamente.",
    })

    // Keep the other params (`next`, `email`) so the page stays as it was.
    const rest = new URLSearchParams(searchParams)
    rest.delete("error")
    rest.delete("error_description")
    const search = rest.toString()

    router.replace(search ? `${pathname}?${search}` : pathname, {
      scroll: false,
    })
  }, [pathname, router, searchParams, title])

  return null
}

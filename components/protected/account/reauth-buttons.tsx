"use client"

import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { SecurityCheckIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import {
  socialProviders,
  type SocialProvider,
  type SocialProviderId,
} from "@/components/auth/social-providers"
import {
  AlertDialogCancel,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useAccount } from "@/hooks/use-account"
import { authClient } from "@/lib/auth/client"

/** One button per linked provider, to sign in again with any of them. */
export function ReauthButtons() {
  const { linkedAccounts, isLoadingLinkedAccounts, errorLinkedAccounts } =
    useAccount()
  const [redirecting, setRedirecting] = useState<SocialProviderId | null>(null)

  if (isLoadingLinkedAccounts) {
    return (
      <Button type="button" disabled aria-busy>
        <Spinner data-icon="inline-start" />
        Confirmar identidade
      </Button>
    )
  }

  // Without the list, offer them all: linking by email covers the rest.
  const linked = errorLinkedAccounts
    ? socialProviders
    : socialProviders.filter(({ id }) =>
        linkedAccounts.some((account) => account.providerId === id)
      )

  async function handleClick({ id }: SocialProvider) {
    setRedirecting(id)

    const { error } = await authClient.signIn.social({
      provider: id,
      callbackURL: "/account",
      errorCallbackURL: "/account",
    })

    if (error) {
      setRedirecting(null)
      toast.error("Não foi possível confirmar sua identidade", {
        description: error.message,
      })
    }
  }

  return linked.map((provider) => {
    const { id, label, icon: Icon } = provider

    return (
      <Button
        key={id}
        type="button"
        variant={linked.length > 1 ? "outline" : "default"}
        disabled={redirecting !== null}
        aria-busy={redirecting === id}
        onClick={() => handleClick(provider)}
      >
        {redirecting === id ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <Icon data-icon="inline-start" />
        )}
        Confirmar com {label}
      </Button>
    )
  })
}

/** The body of a confirm dialog when the sign-in is too old to act. */
export function ReauthPrompt({ action }: { action: string }) {
  return (
    <>
      <AlertDialogHeader>
        <AlertDialogMedia>
          <HugeiconsIcon icon={SecurityCheckIcon} strokeWidth={2} />
        </AlertDialogMedia>
        <AlertDialogTitle>Confirme sua identidade</AlertDialogTitle>
        <AlertDialogDescription>
          Por segurança, {action} exige um login recente. Entre de novo e depois
          volte aqui.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancelar</AlertDialogCancel>
        <ReauthButtons />
      </AlertDialogFooter>
    </>
  )
}

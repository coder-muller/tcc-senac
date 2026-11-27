"use client"

import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { HugeiconsIcon } from "@hugeicons/react"
import { SecurityCheckIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import {
  socialProviders,
  type SocialProvider,
  type SocialProviderId,
} from "@/components/auth/social-providers"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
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

/**
 * To sign in again: one button per linked provider, plus a way back through
 * the sign-in page for anyone with a password (or with no provider left).
 */
export function ReauthButtons({ email }: { email: string }) {
  const queryClient = useQueryClient()
  const { linkedAccounts, isLoadingLinkedAccounts, errorLinkedAccounts } =
    useAccount()
  const [redirecting, setRedirecting] = useState<
    SocialProviderId | "password" | null
  >(null)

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

  const hasPassword = linkedAccounts.some(
    ({ providerId }) => providerId === "credential"
  )
  const showPassword =
    Boolean(errorLinkedAccounts) || hasPassword || linked.length === 0
  const optionCount = linked.length + (showPassword ? 1 : 0)
  const variant = optionCount > 1 ? "outline" : "default"

  async function handleSignInAgain() {
    setRedirecting("password")

    try {
      const { error } = await authClient.signOut()
      if (error) throw error
      queryClient.clear()
      const params = new URLSearchParams({ next: "/account", email })
      window.location.assign(`/sign-in?${params.toString()}`)
    } catch {
      setRedirecting(null)
      toast.error("Não foi possível sair para entrar de novo")
    }
  }

  const buttons = linked.map((provider) => {
    const { id, label, icon: Icon } = provider

    return (
      <Button
        key={id}
        type="button"
        variant={variant}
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

  return (
    <>
      {buttons}
      {showPassword ? (
        <Button
          type="button"
          variant={variant}
          disabled={redirecting !== null}
          aria-busy={redirecting === "password"}
          onClick={handleSignInAgain}
        >
          {redirecting === "password" ? (
            <Spinner data-icon="inline-start" />
          ) : null}
          Entrar novamente
        </Button>
      ) : null}
    </>
  )
}

/** The body of a confirm dialog when the sign-in is too old to act. */
export function ReauthPrompt({
  action,
  email,
}: {
  action: string
  email: string
}) {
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
        <ReauthButtons email={email} />
      </AlertDialogFooter>
    </>
  )
}

/** A confirm dialog around the prompt, for actions that are not one. */
export function ReauthDialog({
  open,
  onOpenChange,
  action,
  email,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  action: string
  email: string
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <ReauthPrompt action={action} email={email} />
      </AlertDialogContent>
    </AlertDialog>
  )
}

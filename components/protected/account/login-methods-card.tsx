"use client"

import { useEffect, useState } from "react"
import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"

import {
  socialProviders,
  type SocialProvider,
} from "@/components/auth/social-providers"
import { ReauthPrompt } from "@/components/protected/account/reauth-buttons"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardFooter } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useAccount } from "@/hooks/use-account"
import { authClient } from "@/lib/auth/client"
import { isSessionFresh } from "@/lib/auth/fresh-age"
import type { LinkedAccount } from "@/server/account/account-schema"

/** The param the `linkSocial` callback brings back to confirm the link. */
const LINKED_PARAM = "linked"

export function LoginMethodsCard({
  sessionCreatedAt,
}: {
  sessionCreatedAt: Date
}) {
  const {
    linkedAccounts,
    isLoadingLinkedAccounts,
    errorLinkedAccounts,
    refetchLinkedAccounts,
  } = useAccount()
  useLinkedToast(isLoadingLinkedAccounts ? undefined : linkedAccounts)

  if (isLoadingLinkedAccounts) {
    return (
      <Card className="gap-0 py-0">
        <ul className="divide-y">
          {socialProviders.map(({ id }) => (
            <li key={id} className="flex items-center gap-3 px-6 py-4">
              <Skeleton className="size-9 shrink-0 rounded-md" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-3 w-32" />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    )
  }

  if (errorLinkedAccounts) {
    return (
      <Card className="items-center gap-3 px-6 text-center">
        <p className="text-sm text-muted-foreground">
          Não foi possível carregar os métodos de login.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refetchLinkedAccounts()}
        >
          Tentar novamente
        </Button>
      </Card>
    )
  }

  const linkedCount = linkedAccounts.length

  return (
    <Card className="gap-0 py-0">
      <ul className="divide-y">
        {socialProviders.map((provider) => (
          <LoginMethodRow
            key={provider.id}
            provider={provider}
            account={linkedAccounts.find(
              ({ providerId }) => providerId === provider.id
            )}
            canUnlink={linkedCount > 1}
            sessionCreatedAt={sessionCreatedAt}
          />
        ))}
      </ul>

      {linkedCount === 1 ? (
        <CardFooter className="border-t bg-muted/40 py-3 text-xs text-muted-foreground [.border-t]:pt-3">
          Conecte outro método para poder desconectar o atual.
        </CardFooter>
      ) : null}
    </Card>
  )
}

/** Confirms the link only once the list already has the provider. */
function useLinkedToast(accounts: LinkedAccount[] | undefined) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    const linked = searchParams.get(LINKED_PARAM)
    if (linked === null || accounts === undefined) return

    const provider = socialProviders.find(({ id }) => id === linked)
    if (provider && accounts.some(({ providerId }) => providerId === linked)) {
      toast.success(`${provider.label} conectado`, {
        // Stable, so Strict Mode does not show it twice.
        id: "login-method-linked",
        description: "Agora você também pode entrar com ele.",
      })
    }

    router.replace(pathname, { scroll: false })
  }, [accounts, pathname, router, searchParams])
}

function LoginMethodRow({
  provider,
  account,
  canUnlink,
  sessionCreatedAt,
}: {
  provider: SocialProvider
  account: LinkedAccount | undefined
  canUnlink: boolean
  sessionCreatedAt: Date
}) {
  const { label, icon: Icon } = provider

  return (
    <li className="flex items-center gap-3 px-6 py-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
        <Icon className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-medium">{label}</span>
        <p className="truncate text-xs text-muted-foreground">
          {account
            ? `Conectado ${formatDistanceToNow(account.createdAt, {
                addSuffix: true,
                locale: ptBR,
              })}`
            : "Não conectado"}
        </p>
      </div>
      {account ? (
        <UnlinkButton
          provider={provider}
          disabled={!canUnlink}
          sessionCreatedAt={sessionCreatedAt}
        />
      ) : (
        <LinkButton provider={provider} />
      )}
    </li>
  )
}

function LinkButton({ provider }: { provider: SocialProvider }) {
  const [isRedirecting, setIsRedirecting] = useState(false)

  async function handleClick() {
    setIsRedirecting(true)

    const { error } = await authClient.linkSocial({
      provider: provider.id,
      callbackURL: `/account?${LINKED_PARAM}=${provider.id}`,
      // Failures come back with `?error=` for the page's error toast.
      errorCallbackURL: "/account",
    })

    if (error) {
      setIsRedirecting(false)
      toast.error(`Não foi possível conectar o ${provider.label}`, {
        description: error.message,
      })
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="shrink-0"
      disabled={isRedirecting}
      aria-busy={isRedirecting}
      onClick={handleClick}
    >
      {isRedirecting ? <Spinner data-icon="inline-start" /> : null}
      Conectar
    </Button>
  )
}

function UnlinkButton({
  provider,
  disabled,
  sessionCreatedAt,
}: {
  provider: SocialProvider
  disabled: boolean
  sessionCreatedAt: Date
}) {
  const [open, setOpen] = useState(false)
  const [isFresh, setIsFresh] = useState(true)
  const { unlinkAccountMutation } = useAccount()
  const isPending = unlinkAccountMutation.isPending

  function handleOpenChange(next: boolean) {
    if (isPending) return
    // Checked on open: the page may have stayed open past the fresh window.
    if (next) setIsFresh(isSessionFresh(sessionCreatedAt))
    setOpen(next)
  }

  function handleConfirm() {
    unlinkAccountMutation.mutate(
      { providerId: provider.id },
      {
        onSuccess: () => {
          setOpen(false)
          toast.success(`${provider.label} desconectado`)
        },
        onError: (error) => {
          // The sign-in may have aged out while the dialog was open.
          if (!isSessionFresh(sessionCreatedAt)) {
            setIsFresh(false)
            return
          }

          toast.error(`Não foi possível desconectar o ${provider.label}`, {
            description: error.message,
          })
        },
      }
    )
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="shrink-0"
            disabled={disabled}
          />
        }
      >
        Desconectar
      </AlertDialogTrigger>
      <AlertDialogContent size={isFresh ? "sm" : "default"}>
        {isFresh ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Desconectar {provider.label}?</AlertDialogTitle>
              <AlertDialogDescription>
                Você não poderá entrar com o {provider.label} até conectá-lo de
                novo.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={isPending}
                aria-busy={isPending}
                onClick={handleConfirm}
              >
                {isPending ? <Spinner data-icon="inline-start" /> : null}
                Desconectar
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        ) : (
          <ReauthPrompt action="desconectar um método" />
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}

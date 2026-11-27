"use client"

import { useEffect, useState } from "react"
import { LockPasswordIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"

import {
  socialProviders,
  type SocialProvider,
} from "@/components/auth/social-providers"
import { ChangePasswordDialog } from "@/components/protected/account/change-password-dialog"
import {
  ReauthDialog,
  ReauthPrompt,
} from "@/components/protected/account/reauth-buttons"
import { SetPasswordDialog } from "@/components/protected/account/set-password-dialog"
import { useDialogGate } from "@/components/protected/account/use-dialog-gate"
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

type RemovableMethod = {
  id: "google" | "github" | "credential"
  label: string
  triggerLabel: string
  title: string
  description: string
  confirmLabel: string
  successTitle: string
  errorTitle: string
  reauthAction: string
}

function socialMethod({ id, label }: SocialProvider): RemovableMethod {
  return {
    id,
    label,
    triggerLabel: "Desconectar",
    title: `Desconectar ${label}?`,
    description: `Você não poderá entrar com o ${label} até conectá-lo de novo.`,
    confirmLabel: "Desconectar",
    successTitle: `${label} desconectado`,
    errorTitle: `Não foi possível desconectar o ${label}`,
    reauthAction: "desconectar um método",
  }
}

function passwordMethod(otherLabels: string): RemovableMethod {
  return {
    id: "credential",
    label: "Email e senha",
    triggerLabel: "Remover senha",
    title: "Remover a senha?",
    description: `Sem a senha, só será possível entrar com ${otherLabels}. Você pode definir uma nova senha depois.`,
    confirmLabel: "Remover senha",
    successTitle: "Senha removida",
    errorTitle: "Não foi possível remover a senha",
    reauthAction: "remover a senha",
  }
}

export function LoginMethodsCard({
  sessionCreatedAt,
  email,
}: {
  sessionCreatedAt: Date
  email: string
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
          {[{ id: "credential" }, ...socialProviders].map(({ id }) => (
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
  const credentialAccount = linkedAccounts.find(
    ({ providerId }) => providerId === "credential"
  )
  const linkedSocialLabels = socialProviders
    .filter(({ id }) =>
      linkedAccounts.some(({ providerId }) => providerId === id)
    )
    .map(({ label }) => label)
    .join(" ou ")

  return (
    <Card className="gap-0 py-0">
      <ul className="divide-y">
        <PasswordRow
          account={credentialAccount}
          canRemove={linkedCount > 1}
          email={email}
          sessionCreatedAt={sessionCreatedAt}
          otherLabels={linkedSocialLabels}
        />
        {socialProviders.map((provider) => (
          <LoginMethodRow
            key={provider.id}
            provider={provider}
            account={linkedAccounts.find(
              ({ providerId }) => providerId === provider.id
            )}
            canUnlink={linkedCount > 1}
            sessionCreatedAt={sessionCreatedAt}
            email={email}
          />
        ))}
      </ul>

      {linkedCount === 1 ? (
        <CardFooter className="border-t bg-muted/40 py-3 text-xs text-muted-foreground [.border-t]:pt-3">
          Adicione outro método para poder remover o atual.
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
  email,
}: {
  provider: SocialProvider
  account: LinkedAccount | undefined
  canUnlink: boolean
  sessionCreatedAt: Date
  email: string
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
          method={socialMethod(provider)}
          disabled={!canUnlink}
          sessionCreatedAt={sessionCreatedAt}
          email={email}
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
      aria-label={`Conectar ${provider.label}`}
      onClick={handleClick}
    >
      {isRedirecting ? <Spinner data-icon="inline-start" /> : null}
      Conectar
    </Button>
  )
}

function PasswordRow({
  account,
  canRemove,
  email,
  sessionCreatedAt,
  otherLabels,
}: {
  account: LinkedAccount | undefined
  canRemove: boolean
  email: string
  sessionCreatedAt: Date
  otherLabels: string
}) {
  const setGate = useDialogGate(sessionCreatedAt)
  const changeGate = useDialogGate()

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-6 py-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
        <HugeiconsIcon
          icon={LockPasswordIcon}
          strokeWidth={2}
          className="size-4"
        />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-medium">Email e senha</span>
        <p className="text-xs text-muted-foreground">
          {account
            ? `Senha definida · ${formatDistanceToNow(account.createdAt, {
                addSuffix: true,
                locale: ptBR,
              })}`
            : "Crie uma senha para entrar também com seu email"}
        </p>
      </div>

      {account ? (
        <div className="flex shrink-0 items-center gap-1 max-sm:w-full max-sm:pl-12">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={changeGate.open}
          >
            Trocar senha
          </Button>
          {canRemove ? (
            <UnlinkButton
              method={passwordMethod(otherLabels)}
              disabled={false}
              sessionCreatedAt={sessionCreatedAt}
              email={email}
            />
          ) : null}
          <ChangePasswordDialog
            key={changeGate.generation}
            open={changeGate.formOpen}
            onOpenChange={(next) =>
              next ? changeGate.open() : changeGate.close()
            }
            email={email}
          />
        </div>
      ) : (
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            onClick={setGate.open}
          >
            Definir senha
          </Button>
          <SetPasswordDialog
            key={setGate.generation}
            open={setGate.formOpen}
            onOpenChange={(next) => (next ? setGate.open() : setGate.close())}
            onSessionExpired={setGate.expire}
          />
          <ReauthDialog
            open={setGate.reauthOpen}
            onOpenChange={setGate.setReauthOpen}
            action="definir uma senha"
            email={email}
          />
        </>
      )}
    </li>
  )
}

function UnlinkButton({
  method,
  disabled,
  sessionCreatedAt,
  email,
}: {
  method: RemovableMethod
  disabled: boolean
  sessionCreatedAt: Date
  email: string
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
      { providerId: method.id },
      {
        onSuccess: () => {
          setOpen(false)
          toast.success(method.successTitle)
        },
        onError: (error) => {
          // The sign-in may have aged out while the dialog was open.
          if (!isSessionFresh(sessionCreatedAt)) {
            setIsFresh(false)
            return
          }

          toast.error(method.errorTitle, { description: error.message })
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
            aria-label={
              method.id === "credential"
                ? method.triggerLabel
                : `${method.triggerLabel} ${method.label}`
            }
          />
        }
      >
        {method.triggerLabel}
      </AlertDialogTrigger>
      <AlertDialogContent size={isFresh ? "sm" : "default"}>
        {isFresh ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>{method.title}</AlertDialogTitle>
              <AlertDialogDescription>
                {method.description}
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
                {method.confirmLabel}
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        ) : (
          <ReauthPrompt action={method.reauthAction} email={email} />
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}

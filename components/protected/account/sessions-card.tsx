"use client"

import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"
import { HugeiconsIcon } from "@hugeicons/react"
import { ComputerIcon, SmartPhone01Icon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useAccount } from "@/hooks/use-account"
import type { AccountSession } from "@/server/account/account-schema"

import { formatIpAddress, parseUserAgent } from "./utils"

export function SessionsCard() {
  const {
    sessions,
    isLoadingSessions,
    errorSessions,
    refetchSessions,
    revokeSessionMutation,
    revokeOtherSessionsMutation,
  } = useAccount()

  if (isLoadingSessions) {
    return (
      <Card className="gap-0 py-0">
        <div className="flex flex-col gap-1.5 border-b px-6 py-4">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-56" />
        </div>
        <ul className="divide-y">
          {[0, 1].map((index) => (
            <li key={index} className="flex items-center gap-3 px-6 py-4">
              <Skeleton className="size-9 shrink-0 rounded-md" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-3 w-24" />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    )
  }

  if (errorSessions) {
    return (
      <Card className="items-center gap-3 px-6 text-center">
        <p className="text-sm text-muted-foreground">
          Não foi possível carregar as sessões.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refetchSessions()}
        >
          Tentar novamente
        </Button>
      </Card>
    )
  }

  const otherCount = sessions.filter((session) => !session.isCurrent).length

  function handleRevoke(session: AccountSession, label: string) {
    revokeSessionMutation.mutate(
      { token: session.token },
      {
        onSuccess: () => {
          toast.success("Sessão encerrada", { description: label })
        },
        onError: (error) => {
          toast.error("Não foi possível encerrar a sessão", {
            description: error.message,
          })
        },
      }
    )
  }

  function handleRevokeOthers() {
    revokeOtherSessionsMutation.mutate(undefined, {
      onSuccess: () => {
        toast.success(
          otherCount === 1
            ? "1 sessão encerrada"
            : `${otherCount} sessões encerradas`
        )
      },
      onError: (error) => {
        toast.error("Não foi possível encerrar as sessões", {
          description: error.message,
        })
      },
    })
  }

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b py-4 [.border-b]:pb-4">
        <CardTitle className="text-sm">
          {sessions.length === 1
            ? "1 sessão ativa"
            : `${sessions.length} sessões ativas`}
        </CardTitle>
        <CardDescription className="text-xs">
          Quem for desconectado precisa entrar de novo naquele dispositivo.
        </CardDescription>
        {otherCount > 0 ? (
          <CardAction className="self-center">
            <CustomAlertDialog
              trigger={
                <Button variant="outline" size="sm">
                  Encerrar outras
                </Button>
              }
              title="Encerrar outras sessões?"
              description={
                otherCount === 1
                  ? "O outro dispositivo conectado precisará entrar de novo. Este continua conectado."
                  : `Os ${otherCount} outros dispositivos conectados precisarão entrar de novo. Este continua conectado.`
              }
              confirmLabel="Encerrar sessões"
              pendingLabel="Encerrando..."
              isPending={revokeOtherSessionsMutation.isPending}
              onConfirm={handleRevokeOthers}
            />
          </CardAction>
        ) : null}
      </CardHeader>

      <ul className="divide-y">
        {sessions.map((session) => (
          <SessionRow
            key={session.token}
            session={session}
            isRevoking={
              revokeSessionMutation.isPending &&
              revokeSessionMutation.variables?.token === session.token
            }
            onRevoke={handleRevoke}
          />
        ))}
      </ul>

      {otherCount === 0 ? (
        <CardFooter className="border-t bg-muted/40 py-3 text-xs text-muted-foreground [.border-t]:pt-3">
          Nenhum outro dispositivo conectado.
        </CardFooter>
      ) : null}
    </Card>
  )
}

function SessionRow({
  session,
  isRevoking,
  onRevoke,
}: {
  session: AccountSession
  isRevoking: boolean
  onRevoke: (session: AccountSession, label: string) => void
}) {
  const { browser, os, isMobile } = parseUserAgent(session.userAgent)
  const DeviceIcon = isMobile ? SmartPhone01Icon : ComputerIcon
  const label = os ? `${browser} no ${os}` : browser
  const meta = [
    formatIpAddress(session.ipAddress),
    session.isCurrent
      ? "Ativa agora"
      : `Ativa ${formatDistanceToNow(session.updatedAt, {
          addSuffix: true,
          locale: ptBR,
        })}`,
  ].filter(Boolean)

  return (
    <li className="flex items-center gap-3 px-6 py-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
        <HugeiconsIcon
          icon={DeviceIcon}
          strokeWidth={2}
          className="size-4"
          aria-hidden
        />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium">{label}</span>
          {session.isCurrent ? (
            <Badge variant="secondary" className="shrink-0">
              Este dispositivo
            </Badge>
          ) : null}
        </div>
        <p className="truncate text-xs text-muted-foreground tabular-nums">
          {meta.join(" · ")}
        </p>
      </div>
      {session.isCurrent ? null : (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="shrink-0"
          disabled={isRevoking}
          aria-busy={isRevoking}
          aria-label={`Encerrar sessão: ${label}`}
          onClick={() => onRevoke(session, label)}
        >
          {isRevoking ? <Spinner data-icon="inline-start" /> : null}
          Encerrar
        </Button>
      )}
    </li>
  )
}

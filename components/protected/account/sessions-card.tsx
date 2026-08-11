"use client"

import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"
import { MonitorIcon, SmartphoneIcon, XIcon } from "lucide-react"
import { toast } from "sonner"

import { useAccount } from "@/hooks/use-account"
import type { AccountSession } from "@/server/account/account-schema"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

import { formatIpAddress, parseUserAgent } from "./utils"

export function SessionsCard() {
  const {
    sessions,
    isLoadingSessions,
    errorSessions,
    refetchSessions,
    revokeSessionMutation,
  } = useAccount()

  function handleRevoke(token: string) {
    revokeSessionMutation.mutate(
      { token },
      {
        onSuccess: () => {
          toast.success("Sessão desconectada com sucesso!")
        },
        onError: (error) => {
          toast.error("Falha ao desconectar sessão", {
            description: error.message,
          })
        },
      }
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sessões ativas</CardTitle>
        <CardDescription>
          Dispositivos conectados à sua conta neste momento.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoadingSessions && <SessionsListSkeleton />}

        {!isLoadingSessions && errorSessions && (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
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
          </div>
        )}

        {!isLoadingSessions && !errorSessions && (
          <ul className="flex flex-col">
            {sessions.map((session, index) => (
              <SessionRow
                key={session.token}
                session={session}
                index={index}
                isRevoking={
                  revokeSessionMutation.isPending &&
                  revokeSessionMutation.variables?.token === session.token
                }
                onRevoke={handleRevoke}
              />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

type SessionRowProps = {
  session: AccountSession
  index: number
  isRevoking: boolean
  onRevoke: (token: string) => void
}

function SessionRow({ session, index, isRevoking, onRevoke }: SessionRowProps) {
  const { browser, os, isMobile } = parseUserAgent(session.userAgent)
  const ipAddress = formatIpAddress(session.ipAddress)
  const DeviceIcon = isMobile ? SmartphoneIcon : MonitorIcon

  return (
    <li
      className="flex list-enter items-center gap-3 border-b py-3 first:pt-0 last:border-b-0 last:pb-0"
      style={{ "--enter-index": index } as React.CSSProperties}
    >
      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <DeviceIcon className="size-4" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium">
            {browser}
            {os ? ` · ${os}` : ""}
          </p>
          {session.isCurrent && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Sessão atual
            </span>
          )}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {ipAddress ? `${ipAddress} · ` : ""}
          Ativa{" "}
          {formatDistanceToNow(session.updatedAt, {
            addSuffix: true,
            locale: ptBR,
          })}
        </p>
      </div>

      {!session.isCurrent && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Desconectar sessão em ${browser}`}
          disabled={isRevoking}
          onClick={() => onRevoke(session.token)}
          className="text-muted-foreground transition-[background-color,color,scale] duration-150 ease-out-strong hover:text-destructive active:scale-[0.96] motion-reduce:active:scale-100"
        >
          <XIcon />
        </Button>
      )}
    </li>
  )
}

function SessionsListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {[0, 1].map((index) => (
        <div key={index} className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-56" />
          </div>
        </div>
      ))}
    </div>
  )
}

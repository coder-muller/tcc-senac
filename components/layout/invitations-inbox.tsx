"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import {
  useAcceptInvitation,
  usePendingInvitationInbox,
  useRejectInvitation,
} from "@/hooks/use-organizations"
import type { PendingInvitation } from "@/server/organizations/organization-schema"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Notification03Icon,
  Tick02Icon,
  Mail01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons"

const roleLabels: Record<string, string> = {
  owner: "Proprietário",
  admin: "Administrador",
  member: "Membro",
}

function getRoleLabel(role: string | null) {
  if (!role) return roleLabels.member
  return roleLabels[role] ?? role
}

type PendingAction = "accept" | "reject"

export function InvitationsInbox() {
  const router = useRouter()
  const {
    invitations,
    isLoading,
    isFetchingNextPage,
    isFetchNextPageError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
  } = usePendingInvitationInbox()
  const acceptInvitation = useAcceptInvitation()
  const rejectInvitation = useRejectInvitation()
  const [pendingActions, setPendingActions] = useState<
    Record<string, PendingAction>
  >({})

  const items = invitations?.data ?? []
  const hasPending = (invitations?.total ?? 0) > 0
  const ariaLabel = hasPending
    ? "Convites, você tem convites pendentes"
    : "Convites"

  function clearPending(invitationId: string) {
    setPendingActions((current) => {
      const next = { ...current }
      delete next[invitationId]
      return next
    })
  }

  function handleAccept(invitation: PendingInvitation) {
    setPendingActions((current) => ({
      ...current,
      [invitation.id]: "accept",
    }))

    acceptInvitation.mutate(
      { invitationId: invitation.id, setActive: false },
      {
        onSuccess: () => {
          toast.success(`Você entrou em ${invitation.organizationName}`)
          router.refresh()
        },
        onError: (error) => toast.error(error.message),
        onSettled: () => clearPending(invitation.id),
      }
    )
  }

  function handleReject(invitation: PendingInvitation) {
    setPendingActions((current) => ({
      ...current,
      [invitation.id]: "reject",
    }))

    rejectInvitation.mutate(
      { invitationId: invitation.id },
      {
        onSuccess: () => {
          toast.success(`Convite de ${invitation.organizationName} recusado`)
        },
        onError: (error) => toast.error(error.message),
        onSettled: () => clearPending(invitation.id),
      }
    )
  }

  return (
    <Popover>
      <PopoverTrigger
        aria-label={ariaLabel}
        className="relative flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 outline-none hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring data-open:bg-sidebar-accent data-open:text-foreground"
      >
        <HugeiconsIcon
          icon={Notification03Icon}
          strokeWidth={2}
          className="size-4"
        />
        {hasPending ? (
          <span
            aria-hidden
            className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-primary ring-2 ring-sidebar"
          />
        ) : null}
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        sideOffset={8}
        className="w-[min(22rem,calc(100vw-2rem))] gap-0 overflow-hidden p-0 duration-150"
      >
        <PopoverHeader className="border-b px-3 py-2.5">
          <PopoverTitle>Convites</PopoverTitle>
          <PopoverDescription className="sr-only">
            Aceite ou recuse convites para empresas
          </PopoverDescription>
        </PopoverHeader>
        <InvitationsInboxBody
          items={items}
          isLoading={isLoading}
          isFetchingNextPage={isFetchingNextPage}
          isFetchNextPageError={isFetchNextPageError}
          error={error}
          hasNextPage={hasNextPage}
          pendingActions={pendingActions}
          onRetry={() => void refetch()}
          onLoadMore={() => void fetchNextPage()}
          onAccept={handleAccept}
          onReject={handleReject}
        />
      </PopoverContent>
    </Popover>
  )
}

function InvitationsInboxBody({
  items,
  isLoading,
  isFetchingNextPage,
  isFetchNextPageError,
  error,
  hasNextPage,
  pendingActions,
  onRetry,
  onLoadMore,
  onAccept,
  onReject,
}: {
  items: PendingInvitation[]
  isLoading: boolean
  isFetchingNextPage: boolean
  isFetchNextPageError: boolean
  error: Error | null
  hasNextPage: boolean
  pendingActions: Record<string, PendingAction>
  onRetry: () => void
  onLoadMore: () => void
  onAccept: (invitation: PendingInvitation) => void
  onReject: (invitation: PendingInvitation) => void
}) {
  if (isLoading) {
    return <InvitationsInboxSkeleton />
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-2 px-3 py-6 text-center">
        <p className="text-sm font-medium">Não foi possível carregar</p>
        <p className="text-xs text-muted-foreground">{error.message}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Tentar de novo
        </Button>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1.5 px-3 py-8 text-center">
        <HugeiconsIcon
          icon={Mail01Icon}
          strokeWidth={2}
          className="size-5 text-muted-foreground"
          aria-hidden
        />
        <p className="text-sm font-medium">Nenhum convite pendente</p>
        <p className="max-w-[16rem] text-xs text-muted-foreground">
          Quando alguém te convidar, o convite aparece aqui.
        </p>
      </div>
    )
  }

  return (
    <>
      <ul className="max-h-[min(22rem,70dvh)] overflow-y-auto overscroll-contain">
        {items.map((invitation) => (
          <InvitationInboxRow
            key={invitation.id}
            invitation={invitation}
            pendingAction={pendingActions[invitation.id]}
            onAccept={() => onAccept(invitation)}
            onReject={() => onReject(invitation)}
          />
        ))}
      </ul>
      {hasNextPage || isFetchNextPageError ? (
        <div className="border-t p-2">
          {isFetchNextPageError && !isFetchingNextPage ? (
            <div className="flex flex-col items-center gap-2 px-1 py-0.5 text-center">
              <p role="alert" className="text-xs text-muted-foreground">
                Não foi possível carregar mais convites.
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={onLoadMore}
              >
                Tentar de novo
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              disabled={isFetchingNextPage}
              onClick={onLoadMore}
            >
              {isFetchingNextPage ? <Spinner className="size-3.5" /> : null}
              {isFetchingNextPage ? "Carregando..." : "Carregar mais"}
            </Button>
          )}
        </div>
      ) : null}
    </>
  )
}

function InvitationInboxRow({
  invitation,
  pendingAction,
  onAccept,
  onReject,
}: {
  invitation: PendingInvitation
  pendingAction: PendingAction | undefined
  onAccept: () => void
  onReject: () => void
}) {
  const isPending = pendingAction !== undefined
  const role = getRoleLabel(invitation.role)

  return (
    <li className="flex items-center gap-2.5 px-3 py-2.5 transition-colors duration-150 hover:bg-muted/40">
      <Avatar className="size-8 rounded-md after:rounded-md">
        {invitation.organizationLogo ? (
          <AvatarImage
            src={invitation.organizationLogo}
            alt=""
            className="rounded-md"
          />
        ) : null}
        <AvatarFallback className="rounded-md bg-primary/10 text-[11px] font-medium text-primary uppercase">
          {invitation.organizationName.slice(0, 2)}
        </AvatarFallback>
      </Avatar>
      <div className="grid min-w-0 flex-1 leading-tight">
        <span className="truncate text-sm font-medium">
          {invitation.organizationName}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {role} · {invitation.inviterName}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        <Tooltip>
          <TooltipTrigger
            disabled={isPending}
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Aceitar convite de ${invitation.organizationName}`}
                aria-busy={pendingAction === "accept"}
                disabled={isPending}
                className="text-muted-foreground transition-[background-color,color,transform] duration-150 ease-out-strong hover:text-foreground active:scale-[0.96] motion-reduce:active:scale-100"
                onClick={onAccept}
              />
            }
          >
            {pendingAction === "accept" ? (
              <Spinner className="size-3.5" aria-hidden />
            ) : (
              <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} />
            )}
          </TooltipTrigger>
          <TooltipContent>Aceitar convite</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            disabled={isPending}
            render={
              <Button
                type="button"
                variant="destructive"
                size="icon-sm"
                aria-label={`Recusar convite de ${invitation.organizationName}`}
                aria-busy={pendingAction === "reject"}
                disabled={isPending}
                className="transition-[background-color,color,transform] duration-150 ease-out-strong active:scale-[0.96] motion-reduce:active:scale-100"
                onClick={onReject}
              />
            }
          >
            {pendingAction === "reject" ? (
              <Spinner className="size-3.5" aria-hidden />
            ) : (
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
            )}
          </TooltipTrigger>
          <TooltipContent>Recusar convite</TooltipContent>
        </Tooltip>
      </div>
    </li>
  )
}

function InvitationsInboxSkeleton() {
  return (
    <div className="flex flex-col">
      {[0, 1, 2].map((index) => (
        <div key={index} className="flex items-center gap-2.5 px-3 py-2.5">
          <Skeleton className="size-8 rounded-md" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-36" />
          </div>
          <Skeleton className="size-8 rounded-md" />
          <Skeleton className="size-8 rounded-md" />
        </div>
      ))}
    </div>
  )
}

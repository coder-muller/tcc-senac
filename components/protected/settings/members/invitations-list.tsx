"use client"

import { useState } from "react"
import { differenceInCalendarDays } from "date-fns"
import { cn } from "@/lib/utils"
import type {
  OrganizationInvitation,
  PaginatedResult,
} from "@/server/organizations/organization-schema"
import { ListCard } from "@/components/protected/list/list-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

import { ListErrorState } from "../shared/list-error-state"
import { getRoleLabel } from "./utils"
import { HugeiconsIcon } from "@hugeicons/react"
import { Mail01Icon, Cancel01Icon } from "@hugeicons/core-free-icons"

function formatInvitationExpiry(expiresAt: Date | string) {
  const date = expiresAt instanceof Date ? expiresAt : new Date(expiresAt)
  const days = differenceInCalendarDays(date, new Date())

  if (days <= 0) return "expira hoje"
  if (days === 1) return "expira amanhã"
  return `expira em ${days} dias`
}

type InvitationsListProps = {
  invitations: PaginatedResult<OrganizationInvitation> | undefined
  isLoading: boolean
  isFetching: boolean
  isFetchingNextPage: boolean
  error: Error | null
  hasNextPage: boolean
  onLoadMore: () => void
  onRetry: () => void
  canCancel: boolean
  onCancel: (invitationId: string) => void
  cancellingInvitationId?: string
}

export function InvitationsList({
  invitations,
  isLoading,
  isFetching,
  isFetchingNextPage,
  error,
  hasNextPage,
  onLoadMore,
  onRetry,
  canCancel,
  onCancel,
  cancellingInvitationId,
}: InvitationsListProps) {
  // Held past the confirm so the dialog keeps its text while it fades out.
  const [invitationToCancel, setInvitationToCancel] =
    useState<OrganizationInvitation | null>(null)
  const isRefetching = isFetching && !isLoading && !isFetchingNextPage
  const total = invitations?.total ?? 0

  return (
    <ListCard>
      <div
        className={cn(
          "transition-opacity duration-150",
          isRefetching && "opacity-60 motion-safe:animate-pulse"
        )}
      >
        {isLoading ? (
          <InvitationsListSkeleton />
        ) : error && !invitations ? (
          <ListErrorState
            title="Ocorreu um erro ao carregar os convites"
            onRetry={onRetry}
          />
        ) : !invitations || invitations.data.length === 0 ? (
          <Empty className="border-0 py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <HugeiconsIcon icon={Mail01Icon} strokeWidth={2} />
              </EmptyMedia>
              <EmptyTitle className="text-base">
                Nenhum convite pendente
              </EmptyTitle>
              <EmptyDescription>
                Convites aguardando aceite aparecem aqui. A pessoa vê o convite
                ao entrar com o e-mail convidado.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="divide-y">
            {invitations.data.map((invitation) => {
              const isCancelling = cancellingInvitationId === invitation.id

              return (
                <li
                  key={invitation.id}
                  className="flex items-center gap-3 px-4 py-3"
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full border border-dashed text-muted-foreground">
                    <HugeiconsIcon
                      icon={Mail01Icon}
                      strokeWidth={2}
                      className="size-4"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {invitation.email}
                    </span>
                    <span
                      className="block truncate text-xs text-muted-foreground"
                      suppressHydrationWarning
                    >
                      Convidado por {invitation.inviterName} ·{" "}
                      {formatInvitationExpiry(invitation.expiresAt)}
                    </span>
                  </div>
                  <Badge variant="outline">
                    {getRoleLabel(invitation.role)}
                  </Badge>
                  {canCancel ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Cancelar convite para ${invitation.email}`}
                      aria-busy={isCancelling}
                      disabled={isCancelling}
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => setInvitationToCancel(invitation)}
                    >
                      {isCancelling ? (
                        <Spinner />
                      ) : (
                        <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
                      )}
                    </Button>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {invitations && invitations.data.length > 0 ? (
        <div className="flex h-12 items-center border-t px-4">
          <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
            <span className="font-medium text-foreground tabular-nums">
              {total}
            </span>{" "}
            {total === 1 ? "convite pendente" : "convites pendentes"}
          </p>
          {hasNextPage ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={isFetchingNextPage}
              onClick={onLoadMore}
            >
              {isFetchingNextPage ? <Spinner /> : null}
              {isFetchingNextPage ? "Carregando..." : "Carregar mais"}
            </Button>
          ) : null}
        </div>
      ) : null}

      <CustomAlertDialog
        open={invitationToCancel !== null}
        onOpenChange={(open) => {
          if (!open) setInvitationToCancel(null)
        }}
        title="Cancelar convite?"
        description={
          invitationToCancel
            ? `O convite para ${invitationToCancel.email} deixará de ser válido.`
            : undefined
        }
        confirmLabel="Cancelar convite"
        pendingLabel="Cancelando..."
        isPending={
          invitationToCancel !== null &&
          cancellingInvitationId === invitationToCancel.id
        }
        onConfirm={() => {
          if (!invitationToCancel) return
          onCancel(invitationToCancel.id)
          setInvitationToCancel(null)
        }}
      />
    </ListCard>
  )
}

function InvitationsListSkeleton() {
  return (
    <ul className="divide-y">
      {Array.from({ length: 3 }, (_, index) => (
        <li key={index} className="flex items-center gap-3 px-4 py-3">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
        </li>
      ))}
    </ul>
  )
}

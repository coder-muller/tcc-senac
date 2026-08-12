"use client"

import { useState, type CSSProperties } from "react"
import { MailIcon, XIcon } from "lucide-react"
import { toast } from "sonner"

import type {
  OrganizationInvitation,
  PaginatedResult,
} from "@/server/organizations/organization-schema"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

import { ListEmptyState } from "../shared/list-empty-state"
import { ListErrorState } from "../shared/list-error-state"
import { getRoleLabel } from "./utils"

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" })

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
  onCancel: (invitationId: string, onSuccess: () => void) => void
  isCancelling: boolean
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
  isCancelling,
}: InvitationsListProps) {
  const [invitationToCancel, setInvitationToCancel] =
    useState<OrganizationInvitation | null>(null)

  const isRefetching = isFetching && !isLoading && !isFetchingNextPage

  return (
    <Card size="sm">
      <CardContent>
        <div
          className={cn(
            "transition-opacity duration-150",
            isRefetching && "opacity-60"
          )}
        >
          {isLoading ? (
            <InvitationsListSkeleton />
          ) : error ? (
            <ListErrorState
              title="Ocorreu um erro ao carregar os convites"
              onRetry={onRetry}
            />
          ) : !invitations || invitations.data.length === 0 ? (
            <ListEmptyState
              icon={MailIcon}
              title="Nenhum convite pendente"
              description="O convite aparece aqui até a pessoa entrar."
            />
          ) : (
            <ul className="flex flex-col">
              {invitations.data.map((invitation, index) => (
                <li
                  key={invitation.id}
                  className="flex list-enter items-center gap-3 border-b py-3 first:pt-0 last:border-b-0 last:pb-0"
                  style={{ "--enter-index": index } as CSSProperties}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {invitation.email}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      Expira em{" "}
                      {dateFormatter.format(new Date(invitation.expiresAt))}
                    </p>
                  </div>

                  <span className="shrink-0 text-sm text-muted-foreground">
                    {getRoleLabel(invitation.role)}
                  </span>

                  {canCancel ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Cancelar convite de ${invitation.email}`}
                      className="text-muted-foreground transition-[background-color,color,scale] duration-150 ease-out-strong hover:text-destructive active:scale-[0.96] motion-reduce:active:scale-100"
                      onClick={() => setInvitationToCancel(invitation)}
                    >
                      <XIcon />
                    </Button>
                  ) : (
                    <div className="size-8 shrink-0" />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
      {hasNextPage ? (
        <CardFooter className="w-full justify-center border-t">
          <Button
            variant="outline"
            disabled={isFetchingNextPage}
            onClick={onLoadMore}
          >
            {isFetchingNextPage ? <Spinner /> : null}
            {isFetchingNextPage ? "Carregando..." : "Carregar mais"}
          </Button>
        </CardFooter>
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
        isPending={isCancelling}
        onConfirm={() => {
          if (!invitationToCancel) return
          onCancel(invitationToCancel.id, () => {
            toast.success(`Convite de ${invitationToCancel.email} cancelado`)
            setInvitationToCancel(null)
          })
        }}
      />
    </Card>
  )
}

function InvitationsListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {[0, 1].map((index) => (
        <div key={index} className="flex items-center gap-3">
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3 w-32" />
          </div>
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </div>
  )
}

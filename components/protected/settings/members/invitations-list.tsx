"use client"

import { useState, type CSSProperties } from "react"
import { XIcon } from "lucide-react"
import { toast } from "sonner"

import type {
  OrganizationInvitation,
  PaginatedResult,
} from "@/server/organizations/organization-schema"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

import { ListPagination } from "../shared/list-pagination"
import { getRoleLabel } from "./utils"

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" })

type InvitationsListProps = {
  invitations: PaginatedResult<OrganizationInvitation> | undefined
  isLoading: boolean
  isFetching: boolean
  error: Error | null
  page: number
  limit: number
  hasPreviousPage: boolean
  hasNextPage: boolean
  onPageChange: (page: number) => void
  onRetry: () => void
  canCancel: boolean
  onCancel: (invitationId: string, onSuccess: () => void) => void
  isCancelling: boolean
}

export function InvitationsList({
  invitations,
  isLoading,
  isFetching,
  error,
  page,
  limit,
  hasPreviousPage,
  hasNextPage,
  onPageChange,
  onRetry,
  canCancel,
  onCancel,
  isCancelling,
}: InvitationsListProps) {
  const [invitationToCancel, setInvitationToCancel] =
    useState<OrganizationInvitation | null>(null)

  const isEmpty = !invitations || invitations.data.length === 0

  if (!isLoading && !error && isEmpty) {
    return null
  }

  const showPagination = (invitations?.total ?? 0) > 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>Convites pendentes</CardTitle>
        <CardDescription>Ainda não aceitos.</CardDescription>
      </CardHeader>
      <CardContent>
        <div
          className={cn(
            "transition-opacity duration-150",
            isFetching && !isLoading && "opacity-60"
          )}
        >
          {isLoading ? (
            <InvitationsListSkeleton />
          ) : error ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <p className="text-sm text-muted-foreground">{error.message}</p>
              <Button variant="outline" size="sm" onClick={onRetry}>
                Tentar novamente
              </Button>
            </div>
          ) : (
            <ul className="flex flex-col">
              {invitations?.data.map((invitation, index) => (
                <li
                  key={invitation.id}
                  className="flex list-enter items-center gap-3 border-b py-3 first:pt-0 last:border-b-0 last:pb-0"
                  style={{ "--enter-index": index } as CSSProperties}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {invitation.email}
                    </p>
                    <p className="text-xs text-muted-foreground sm:hidden">
                      Expira em{" "}
                      {dateFormatter.format(new Date(invitation.expiresAt))}
                    </p>
                  </div>

                  <span className="shrink-0 text-sm text-muted-foreground">
                    {getRoleLabel(invitation.role)}
                  </span>

                  <span className="hidden w-24 shrink-0 text-right text-xs text-muted-foreground tabular-nums sm:block">
                    {dateFormatter.format(new Date(invitation.expiresAt))}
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
      {showPagination ? (
        <CardFooter className="w-full border-t">
          <ListPagination
            page={page}
            limit={limit}
            total={invitations?.total ?? 0}
            hasPreviousPage={hasPreviousPage}
            hasNextPage={hasNextPage}
            onPageChange={onPageChange}
          />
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

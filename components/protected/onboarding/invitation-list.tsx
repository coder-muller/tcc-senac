"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { useAcceptInvitation } from "@/hooks/use-organizations"
import type { PendingInvitation } from "@/server/organizations/organization-schema"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

const roleLabels: Record<string, string> = {
  owner: "Proprietário",
  admin: "Administrador",
  member: "Membro",
}

export function InvitationList({
  invitations,
}: {
  invitations: PendingInvitation[]
}) {
  const router = useRouter()
  const acceptInvitation = useAcceptInvitation()
  const [acceptingId, setAcceptingId] = React.useState<string | null>(null)

  function handleAccept(invitationId: string) {
    setAcceptingId(invitationId)

    acceptInvitation.mutate(
      { invitationId },
      {
        onSuccess: () => router.refresh(),
        onError: (error) => {
          setAcceptingId(null)
          toast.error(error.message)
        },
      }
    )
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border bg-card shadow-xs">
      {invitations.map((invitation) => {
        const isAccepting = acceptingId === invitation.id
        const role = invitation.role
          ? (roleLabels[invitation.role] ?? invitation.role)
          : roleLabels.member

        return (
          <li
            key={invitation.id}
            className="flex items-center gap-3 p-3 transition-colors duration-150 hover:bg-muted/40"
          >
            <Avatar className="rounded-md after:rounded-md">
              {invitation.organizationLogo ? (
                <AvatarImage
                  src={invitation.organizationLogo}
                  alt={invitation.organizationName}
                  className="rounded-md"
                />
              ) : null}
              <AvatarFallback className="rounded-md bg-primary/10 text-xs font-medium text-primary uppercase">
                {invitation.organizationName.slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 leading-tight">
              <span className="truncate text-sm font-medium">
                {invitation.organizationName}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {role} · convidado por {invitation.inviterName}
              </span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleAccept(invitation.id)}
              disabled={acceptingId !== null}
              aria-busy={isAccepting}
            >
              {isAccepting ? (
                <>
                  <Spinner className="size-4" aria-hidden />
                  <span className="sr-only">Aceitando convite</span>
                </>
              ) : (
                "Aceitar"
              )}
            </Button>
          </li>
        )
      })}
    </ul>
  )
}

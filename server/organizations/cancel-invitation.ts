"use server"

import { and, eq } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { db } from "@/lib/db"
import { invitations } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

import { getActiveMemberContext } from "./get-active-member"

export async function cancelInvitation(input: {
  invitationId: string
}): Promise<{ data: { invitationId: string } } | { error: string }> {
  if (!input.invitationId) {
    return { error: "Convite inválido" }
  }

  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const requestHeaders = await headers()

  const hasPermission = await auth.api.hasPermission({
    headers: requestHeaders,
    body: {
      organizationId: context.data.organizationId,
      permissions: { invitation: ["cancel"] },
    },
  })

  if (!hasPermission.success) {
    return { error: "Você não tem permissão para cancelar convites" }
  }

  const [invitation] = await db
    .select({
      email: invitations.email,
      role: invitations.role,
      status: invitations.status,
      expiresAt: invitations.expiresAt,
    })
    .from(invitations)
    .where(
      and(
        eq(invitations.id, input.invitationId),
        eq(invitations.organizationId, context.data.organizationId)
      )
    )
    .limit(1)

  if (!invitation) {
    return { error: "Convite não encontrado" }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  try {
    await auth.api.cancelInvitation({
      body: { invitationId: input.invitationId },
      headers: requestHeaders,
    })

    try {
      await recordAuditLog(db, {
        organizationId: context.data.organizationId,
        actor,
        action: "invitation.cancel",
        entityType: "invitation",
        entityId: input.invitationId,
        entityLabel: invitation.email,
        previous: invitation,
        next: null,
      })
    } catch (error) {
      const auditError = getAuditErrorMessage(error)

      if (auditError) {
        return { error: auditError }
      }

      throw error
    }

    return { data: { invitationId: input.invitationId } }
  } catch (error) {
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    return { error: "Não foi possível cancelar o convite" }
  }
}

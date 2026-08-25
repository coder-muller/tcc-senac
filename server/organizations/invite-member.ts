"use server"

import { headers } from "next/headers"
import { isAPIError } from "better-auth/api"

import { auth } from "@/lib/auth/server"
import { db } from "@/lib/db"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

import { getActiveMemberContext } from "./get-active-member"
import {
  inviteMemberSchema,
  type InviteMemberInput,
} from "./organization-schema"

function inviteErrorMessage(error: unknown): string {
  if (!isAPIError(error) || typeof error.body?.code !== "string") {
    return "Não foi possível criar o convite"
  }

  switch (error.body.code) {
    case "USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION":
      return "Este e-mail já é membro da organização"
    case "USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION":
      return "Já existe um convite pendente para este e-mail"
    default:
      return "Não foi possível criar o convite"
  }
}

export async function inviteMember(
  input: InviteMemberInput
): Promise<{ data: { invitationId: string } } | { error: string }> {
  const result = inviteMemberSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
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
      permissions: { invitation: ["create"] },
    },
  })

  if (!hasPermission.success) {
    return { error: "Você não tem permissão para convidar membros" }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  try {
    const invitation = await auth.api.createInvitation({
      body: {
        email: result.data.email,
        role: result.data.role,
        organizationId: context.data.organizationId,
      },
      headers: requestHeaders,
    })

    try {
      await recordAuditLog(db, {
        organizationId: context.data.organizationId,
        actor,
        action: "invitation.create",
        entityType: "invitation",
        entityId: invitation.id,
        entityLabel: result.data.email,
        previous: null,
        next: {
          id: invitation.id,
          email: result.data.email,
          role: result.data.role,
        },
      })
    } catch (error) {
      const auditError = getAuditErrorMessage(error)

      if (auditError) {
        return { error: auditError }
      }

      throw error
    }

    return { data: { invitationId: invitation.id } }
  } catch (error) {
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    return { error: inviteErrorMessage(error) }
  }
}

"use server"

import { headers } from "next/headers"

import { hasOwnerRole } from "@/lib/auth/role-can"
import { auth } from "@/lib/auth/server"
import { db } from "@/lib/db"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

import { ensureActiveOrganization } from "./ensure-active-organization"
import { getActiveMemberContext } from "./get-active-member"

export async function leaveOrganization(): Promise<
  | {
      data: {
        organizationId: string
        nextOrganizationId: string | null
      }
    }
  | { error: string }
> {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  if (hasOwnerRole(context.data.member.role)) {
    return {
      error:
        "O proprietário não pode sair da organização. Exclua a organização se quiser encerrá-la",
    }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const requestHeaders = await headers()
  const { userId, organizationId } = context.data

  try {
    await auth.api.leaveOrganization({
      body: { organizationId },
      headers: requestHeaders,
    })
  } catch {
    return { error: "Não foi possível sair da organização" }
  }

  try {
    await recordAuditLog(db, {
      organizationId,
      actor,
      action: "member.leave",
      entityType: "member",
      entityId: context.data.member.id,
      entityLabel: actor.name,
      previous: {
        memberId: context.data.member.id,
        userId,
        role: context.data.member.role,
      },
      next: null,
    })
  } catch (error) {
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    throw error
  }

  const nextOrganizationId = await ensureActiveOrganization(
    userId,
    requestHeaders
  )

  return { data: { organizationId, nextOrganizationId } }
}

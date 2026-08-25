"use server"

import { and, eq } from "drizzle-orm"
import { headers } from "next/headers"

import { hasOwnerRole } from "@/lib/auth/role-can"
import { auth } from "@/lib/auth/server"
import { db } from "@/lib/db"
import { members, users } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

import { getActiveMemberContext } from "./get-active-member"

export async function removeMember(input: {
  memberId: string
}): Promise<{ data: { memberId: string } } | { error: string }> {
  if (!input.memberId) {
    return { error: "Membro inválido" }
  }

  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  if (input.memberId === context.data.member.id) {
    return { error: "Use a opção de sair da organização para se remover" }
  }

  const requestHeaders = await headers()

  const hasPermission = await auth.api.hasPermission({
    headers: requestHeaders,
    body: {
      organizationId: context.data.organizationId,
      permissions: { member: ["delete"] },
    },
  })

  if (!hasPermission.success) {
    return { error: "Você não tem permissão para remover membros" }
  }

  const [target] = await db
    .select({
      id: members.id,
      role: members.role,
      name: users.name,
      email: users.email,
    })
    .from(members)
    .innerJoin(users, eq(members.userId, users.id))
    .where(
      and(
        eq(members.id, input.memberId),
        eq(members.organizationId, context.data.organizationId)
      )
    )
    .limit(1)

  if (!target) {
    return { error: "Membro não encontrado" }
  }

  if (hasOwnerRole(target.role)) {
    return { error: "O proprietário não pode ser removido" }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  try {
    await auth.api.removeMember({
      body: {
        memberIdOrEmail: target.id,
        organizationId: context.data.organizationId,
      },
      headers: requestHeaders,
    })

    try {
      await recordAuditLog(db, {
        organizationId: context.data.organizationId,
        actor,
        action: "member.remove",
        entityType: "member",
        entityId: target.id,
        entityLabel: target.name || target.email,
        previous: {
          memberId: target.id,
          role: target.role,
          name: target.name,
          email: target.email,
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

    return { data: { memberId: target.id } }
  } catch (error) {
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    return { error: "Não foi possível remover o membro" }
  }
}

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
import {
  updateMemberRoleSchema,
  type UpdateMemberRoleInput,
} from "./organization-schema"

export async function updateMemberRole(
  input: UpdateMemberRoleInput
): Promise<{ data: { memberId: string } } | { error: string }> {
  const result = updateMemberRoleSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  if (result.data.memberId === context.data.member.id) {
    return { error: "Você não pode alterar o próprio papel" }
  }

  const requestHeaders = await headers()

  const hasPermission = await auth.api.hasPermission({
    headers: requestHeaders,
    body: {
      organizationId: context.data.organizationId,
      permissions: { member: ["update"] },
    },
  })

  if (!hasPermission.success) {
    return { error: "Você não tem permissão para alterar papéis" }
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
        eq(members.id, result.data.memberId),
        eq(members.organizationId, context.data.organizationId)
      )
    )
    .limit(1)

  if (!target) {
    return { error: "Membro não encontrado" }
  }

  if (hasOwnerRole(target.role)) {
    return { error: "O papel do proprietário não pode ser alterado" }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  try {
    await auth.api.updateMemberRole({
      body: {
        memberId: target.id,
        role: result.data.role,
        organizationId: context.data.organizationId,
      },
      headers: requestHeaders,
    })

    try {
      await recordAuditLog(db, {
        organizationId: context.data.organizationId,
        actor,
        action: "member.role.update",
        entityType: "member",
        entityId: target.id,
        entityLabel: target.name || target.email,
        previous: { memberId: target.id, role: target.role },
        next: { memberId: target.id, role: result.data.role },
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

    return { error: "Não foi possível alterar o papel do membro" }
  }
}

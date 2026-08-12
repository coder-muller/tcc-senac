"use server"

import { and, eq } from "drizzle-orm"
import { headers } from "next/headers"

import { hasOwnerRole } from "@/lib/auth/role-can"
import { auth } from "@/lib/auth/server"
import { db } from "@/lib/db"
import { members } from "@/lib/db/schema"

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
    .select({ id: members.id, role: members.role })
    .from(members)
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

  try {
    await auth.api.removeMember({
      body: {
        memberIdOrEmail: target.id,
        organizationId: context.data.organizationId,
      },
      headers: requestHeaders,
    })

    return { data: { memberId: target.id } }
  } catch {
    return { error: "Não foi possível remover o membro" }
  }
}

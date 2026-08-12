import { and, eq } from "drizzle-orm"

import { requireApiSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { members } from "@/lib/db/schema"

export type ActiveMemberContext = {
  userId: string
  organizationId: string
  member: {
    id: string
    role: string
  }
}

export async function getActiveMemberContext(): Promise<
  { data: ActiveMemberContext } | { error: string }
> {
  const session = await requireApiSession()

  if ("error" in session) {
    return { error: session.error }
  }

  const organizationId = session.session.activeOrganizationId

  if (!organizationId) {
    return { error: "Nenhuma organização ativa" }
  }

  const [member] = await db
    .select({ id: members.id, role: members.role })
    .from(members)
    .where(
      and(
        eq(members.organizationId, organizationId),
        eq(members.userId, session.user.id)
      )
    )
    .limit(1)

  if (!member) {
    return { error: "Você não é membro desta organização" }
  }

  return {
    data: {
      userId: session.user.id,
      organizationId,
      member,
    },
  }
}

import { and, eq } from "drizzle-orm"
import { cache } from "react"

import { requireApiSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { members } from "@/lib/db/schema"
import { getOrganizationAccess } from "@/server/verification/get-organization-access"

export type ActiveMemberContext = {
  userId: string
  organizationId: string
  member: {
    id: string
    role: string
  }
}

/** Deduplicated per request: every access guard in a render shares one lookup. */
export const getActiveMemberContext = cache(
  async (): Promise<{ data: ActiveMemberContext } | { error: string }> => {
    const session = await requireApiSession()

    if ("error" in session) {
      return { error: session.error }
    }

    const organizationId = session.session.activeOrganizationId

    if (!organizationId) {
      return { error: "Nenhuma empresa ativa" }
    }

    const [[member], access] = await Promise.all([
      db
        .select({ id: members.id, role: members.role })
        .from(members)
        .where(
          and(
            eq(members.organizationId, organizationId),
            eq(members.userId, session.user.id)
          )
        )
        .limit(1),
      getOrganizationAccess(organizationId),
    ])

    if (!member) {
      return { error: "Você não é membro desta empresa" }
    }

    // A blocked organization (owner unverified past the trial) stops every org-scoped action here.
    if (access.status === "blocked") {
      return { error: "Sua conta precisa ser verificada para continuar" }
    }

    return {
      data: {
        userId: session.user.id,
        organizationId,
        member,
      },
    }
  }
)

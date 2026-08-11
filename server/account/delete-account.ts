"use server"

import { and, eq, inArray } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireFreshApiSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { members, organizations } from "@/lib/db/schema"

export async function deleteAccount(): Promise<
  { data: { success: boolean } } | { error: string }
> {
  const session = await requireFreshApiSession()

  if ("error" in session) {
    return { error: session.error }
  }

  try {
    await db.transaction(async (tx) => {
      const ownedOrganizations = await tx
        .select({ id: organizations.id })
        .from(members)
        .where(
          and(eq(members.userId, session.user.id), eq(members.role, "owner"))
        )

      const ownedOrganizationIds = ownedOrganizations.map(
        (organization) => organization.id
      )

      if (ownedOrganizationIds.length > 0) {
        await tx
          .delete(organizations)
          .where(inArray(organizations.id, ownedOrganizationIds))
      }
    })

    await auth.api.deleteUser({
      headers: await headers(),
      body: { callbackURL: "/sign-in" },
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível deletar a conta" }
  }
}

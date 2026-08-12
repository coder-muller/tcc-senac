"use server"

import { and, asc, eq } from "drizzle-orm"

import { requireApiSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { members, organizations } from "@/lib/db/schema"

export type OwnedOrganization = {
  id: string
  name: string
}

export async function getOwnedOrganizations(): Promise<
  { data: OwnedOrganization[] } | { error: string }
> {
  const session = await requireApiSession()

  if ("error" in session) {
    return { error: session.error }
  }

  try {
    const data = await db
      .select({
        id: organizations.id,
        name: organizations.name,
      })
      .from(members)
      .innerJoin(organizations, eq(members.organizationId, organizations.id))
      .where(
        and(eq(members.userId, session.user.id), eq(members.role, "owner"))
      )
      .orderBy(asc(organizations.name))

    return { data }
  } catch {
    return { error: "Não foi possível carregar as organizações" }
  }
}

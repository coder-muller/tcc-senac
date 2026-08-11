"use server"

import { and, desc, eq, gt, sql } from "drizzle-orm"

import { getSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { invitations, organizations, users } from "@/lib/db/schema"

import type { PendingInvitation } from "./organization-schema"

export async function getPendingInvitations(): Promise<
  { data: PendingInvitation[] } | { error: string }
> {
  const session = await getSession()

  if (!session) {
    return { error: "Não autorizado" }
  }

  const rows = await db
    .select({
      id: invitations.id,
      role: invitations.role,
      expiresAt: invitations.expiresAt,
      organizationName: organizations.name,
      organizationLogo: organizations.logo,
      inviterName: users.name,
    })
    .from(invitations)
    .innerJoin(organizations, eq(invitations.organizationId, organizations.id))
    .innerJoin(users, eq(invitations.inviterId, users.id))
    .where(
      and(
        sql`lower(${invitations.email}) = ${session.user.email.toLowerCase()}`,
        eq(invitations.status, "pending"),
        gt(invitations.expiresAt, new Date())
      )
    )
    .orderBy(desc(invitations.createdAt))

  return {
    data: rows.map((invitation) => ({
      id: invitation.id,
      role: invitation.role,
      expiresAt: invitation.expiresAt ?? new Date(),
      organizationName: invitation.organizationName,
      organizationLogo: invitation.organizationLogo,
      inviterName: invitation.inviterName,
    })),
  }
}

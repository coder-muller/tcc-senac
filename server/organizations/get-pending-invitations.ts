"use server"

import { and, count, desc, eq, gt, sql } from "drizzle-orm"

import { getSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { invitations, organizations, users } from "@/lib/db/schema"

import {
  getPendingInvitationsSchema,
  type GetPendingInvitationsInput,
  type PaginatedResult,
  type PendingInvitation,
} from "./organization-schema"

export async function getPendingInvitations(
  input: GetPendingInvitationsInput = {}
): Promise<PaginatedResult<PendingInvitation> | { error: string }> {
  const result = getPendingInvitationsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await getSession()

  if (!session) {
    return { error: "Não autorizado" }
  }

  const { page, limit } = result.data
  const where = and(
    sql`lower(${invitations.email}) = ${session.user.email.toLowerCase()}`,
    eq(invitations.status, "pending"),
    gt(invitations.expiresAt, new Date())
  )

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: invitations.id,
        role: invitations.role,
        expiresAt: invitations.expiresAt,
        organizationName: organizations.name,
        organizationLogo: organizations.logo,
        inviterName: users.name,
      })
      .from(invitations)
      .innerJoin(
        organizations,
        eq(invitations.organizationId, organizations.id)
      )
      .innerJoin(users, eq(invitations.inviterId, users.id))
      .where(where)
      .orderBy(desc(invitations.createdAt), desc(invitations.id))
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ total: count() }).from(invitations).where(where),
  ])

  return {
    data: rows.map((invitation) => ({
      id: invitation.id,
      role: invitation.role,
      expiresAt: invitation.expiresAt ?? new Date(),
      organizationName: invitation.organizationName,
      organizationLogo: invitation.organizationLogo,
      inviterName: invitation.inviterName,
    })),
    total,
  }
}

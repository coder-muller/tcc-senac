"use server"

import { and, count, desc, eq, gt, lt, or, sql, type SQL } from "drizzle-orm"

import { getSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { invitations, organizations, users } from "@/lib/db/schema"

import {
  getPendingInvitationsSchema,
  type GetPendingInvitationsInput,
  type PendingInvitationsPage,
} from "./organization-schema"

export async function getPendingInvitations(
  input: GetPendingInvitationsInput = {}
): Promise<PendingInvitationsPage | { error: string }> {
  const result = getPendingInvitationsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await getSession()

  if (!session) {
    return { error: "Não autorizado" }
  }

  const { cursor, limit } = result.data
  const pendingFilters: SQL[] = [
    sql`lower(${invitations.email}) = ${session.user.email.toLowerCase()}`,
    eq(invitations.status, "pending"),
    gt(invitations.expiresAt, new Date()),
  ]
  const filters = [...pendingFilters]

  if (cursor) {
    const cursorFilter = or(
      lt(invitations.createdAt, cursor.createdAt),
      and(
        eq(invitations.createdAt, cursor.createdAt),
        lt(invitations.id, cursor.id)
      )
    )

    if (cursorFilter) {
      filters.push(cursorFilter)
    }
  }

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: invitations.id,
        role: invitations.role,
        expiresAt: invitations.expiresAt,
        createdAt: invitations.createdAt,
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
      .where(and(...filters))
      .orderBy(desc(invitations.createdAt), desc(invitations.id))
      .limit(limit + 1),
    db
      .select({ total: count() })
      .from(invitations)
      .where(and(...pendingFilters)),
  ])

  const hasMore = rows.length > limit
  const page = hasMore ? rows.slice(0, limit) : rows
  const last = page[page.length - 1]

  return {
    data: page.map((invitation) => ({
      id: invitation.id,
      role: invitation.role,
      expiresAt: invitation.expiresAt ?? new Date(),
      organizationName: invitation.organizationName,
      organizationLogo: invitation.organizationLogo,
      inviterName: invitation.inviterName,
    })),
    total,
    nextCursor:
      hasMore && last ? { createdAt: last.createdAt, id: last.id } : null,
  }
}

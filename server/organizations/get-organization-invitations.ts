"use server"

import { and, count, desc, eq, gt, ilike } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { db } from "@/lib/db"
import { invitations, users } from "@/lib/db/schema"

import { getActiveMemberContext } from "./get-active-member"
import {
  getInvitationsSchema,
  type GetInvitationsInput,
  type OrganizationInvitation,
  type PaginatedResult,
} from "./organization-schema"

export async function getOrganizationInvitations(
  input: GetInvitationsInput
): Promise<PaginatedResult<OrganizationInvitation> | { error: string }> {
  const result = getInvitationsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const requestHeaders = await headers()

  const hasPermission = await auth.api.hasPermission({
    headers: requestHeaders,
    body: {
      organizationId: context.data.organizationId,
      permissions: { invitation: ["create"] },
    },
  })

  if (!hasPermission.success) {
    return { error: "Você não tem permissão para ver convites" }
  }

  const { search, page, limit } = result.data

  const filters = [
    eq(invitations.organizationId, context.data.organizationId),
    eq(invitations.status, "pending"),
    gt(invitations.expiresAt, new Date()),
    search ? ilike(invitations.email, `%${search}%`) : undefined,
  ].filter((filter) => filter !== undefined)

  const where = and(...filters)

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: invitations.id,
        email: invitations.email,
        role: invitations.role,
        expiresAt: invitations.expiresAt,
        inviterName: users.name,
      })
      .from(invitations)
      .leftJoin(users, eq(invitations.inviterId, users.id))
      .where(where)
      .orderBy(desc(invitations.createdAt), desc(invitations.id))
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ total: count() }).from(invitations).where(where),
  ])

  return {
    data: rows.map((invitation) => ({
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
      inviterName: invitation.inviterName ?? "—",
    })),
    total,
  }
}

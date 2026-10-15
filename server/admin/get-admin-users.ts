"use server"

import { and, count, desc, isNull, or } from "drizzle-orm"

import { requirePlatformAdmin } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"
import { trialEndsAt } from "@/lib/verification/trial"

import {
  getAdminUsersSchema,
  type AdminUserListItem,
  type GetAdminUsersInput,
  type PaginatedAdminResult,
} from "./admin-schema"
import { ilikeContains } from "./ilike"

export async function getAdminUsers(
  input: GetAdminUsersInput
): Promise<PaginatedAdminResult<AdminUserListItem> | { error: string }> {
  const parsed = getAdminUsersSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requirePlatformAdmin()

  if ("error" in session) {
    return { error: session.error }
  }

  const { search, page, limit, verification } = parsed.data
  const filters = []

  if (search) {
    const match = or(
      ilikeContains(users.name, search),
      ilikeContains(users.email, search)
    )

    if (match) {
      filters.push(match)
    }
  }

  if (verification === "unverified") {
    filters.push(isNull(users.verifiedAt))
  }

  const where = filters.length > 0 ? and(...filters) : undefined

  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        image: users.image,
        role: users.role,
        banned: users.banned,
        createdAt: users.createdAt,
        verifiedAt: users.verifiedAt,
        trialStartedAt: users.trialStartedAt,
      })
      .from(users)
      .where(where)
      .orderBy(desc(users.createdAt), desc(users.id))
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ total: count() }).from(users).where(where),
  ])

  return {
    data: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      image: row.image,
      role: row.role,
      banned: row.banned ?? false,
      createdAt: row.createdAt,
      verifiedAt: row.verifiedAt,
      trialEndsAt: row.trialStartedAt ? trialEndsAt(row.trialStartedAt) : null,
    })),
    total: totalRows[0]?.total ?? 0,
    viewerId: session.user.id,
  }
}

"use server"

import { and, asc, count, desc, eq, inArray, or } from "drizzle-orm"

import { db } from "@/lib/db"
import { members, users } from "@/lib/db/schema"
import { ilikeContains } from "@/server/admin/ilike"

import { getActiveMemberContext } from "./get-active-member"
import {
  getMembersSchema,
  memberRoleFilters,
  type GetMembersInput,
  type OrganizationMember,
  type PaginatedResult,
} from "./organization-schema"

export async function getMembers(
  input: GetMembersInput
): Promise<PaginatedResult<OrganizationMember> | { error: string }> {
  const result = getMembersSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const { search, roles, sort, page, limit } = result.data

  const filters = [
    eq(members.organizationId, context.data.organizationId),
    search
      ? or(
          ilikeContains(users.name, search),
          ilikeContains(users.email, search)
        )
      : undefined,
    roles.length > 0 && roles.length < memberRoleFilters.length
      ? inArray(members.role, roles)
      : undefined,
  ].filter((filter) => filter !== undefined)

  const where = and(...filters)
  const orderBy =
    sort === "joined"
      ? [desc(members.createdAt), desc(members.id)]
      : [asc(users.name), desc(members.createdAt), desc(members.id)]

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: members.id,
        role: members.role,
        createdAt: members.createdAt,
        user: {
          id: users.id,
          name: users.name,
          email: users.email,
          image: users.image,
        },
      })
      .from(members)
      .innerJoin(users, eq(members.userId, users.id))
      .where(where)
      .orderBy(...orderBy)
      .limit(limit)
      .offset((page - 1) * limit),
    db
      .select({ total: count() })
      .from(members)
      .innerJoin(users, eq(members.userId, users.id))
      .where(where),
  ])

  return {
    data: rows.map((member) => ({
      id: member.id,
      role: member.role,
      createdAt: member.createdAt,
      user: {
        id: member.user.id,
        name: member.user.name,
        email: member.user.email,
        image: member.user.image ?? null,
      },
    })),
    total,
  }
}

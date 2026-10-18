"use server"

import { and, count, desc, eq, or, sql, sum } from "drizzle-orm"

import { requirePlatformAdmin } from "@/lib/auth/session"
import { db } from "@/lib/db"
import {
  customerDocuments,
  members,
  organizationSettings,
  organizations,
} from "@/lib/db/schema"
import { DEFAULT_STORAGE_LIMIT_BYTES } from "@/lib/storage/storage-limit"

import {
  getAdminListSchema,
  type AdminOrganizationListItem,
  type GetAdminListInput,
  type PaginatedAdminResult,
} from "./admin-schema"
import { ilikeContains } from "./ilike"

export async function getAdminOrganizations(
  input: GetAdminListInput
): Promise<
  PaginatedAdminResult<AdminOrganizationListItem> | { error: string }
> {
  const parsed = getAdminListSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requirePlatformAdmin()

  if ("error" in session) {
    return { error: session.error }
  }

  const { search, page, limit } = parsed.data
  const filters = []

  if (search) {
    const match = or(
      ilikeContains(organizations.name, search),
      ilikeContains(organizations.slug, search)
    )

    if (match) {
      filters.push(match)
    }
  }

  const where = filters.length > 0 ? and(...filters) : undefined
  const memberCounts = db
    .select({
      organizationId: members.organizationId,
      memberCount: count().as("member_count"),
    })
    .from(members)
    .groupBy(members.organizationId)
    .as("member_counts")
  const documentUsage = db
    .select({
      organizationId: customerDocuments.organizationId,
      usedBytes: sum(customerDocuments.sizeBytes).as("used_bytes"),
    })
    .from(customerDocuments)
    .groupBy(customerDocuments.organizationId)
    .as("document_usage")

  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        logo: organizations.logo,
        createdAt: organizations.createdAt,
        memberCount:
          sql<number>`coalesce(${memberCounts.memberCount}, 0)`.mapWith(Number),
        usedBytes: sql<number>`coalesce(${documentUsage.usedBytes}, 0)`.mapWith(
          Number
        ),
        storageLimitBytes:
          sql<number>`coalesce(${organizationSettings.storageLimitBytes}, ${DEFAULT_STORAGE_LIMIT_BYTES})`.mapWith(
            Number
          ),
      })
      .from(organizations)
      .leftJoin(memberCounts, eq(memberCounts.organizationId, organizations.id))
      .leftJoin(
        documentUsage,
        eq(documentUsage.organizationId, organizations.id)
      )
      .leftJoin(
        organizationSettings,
        eq(organizationSettings.organizationId, organizations.id)
      )
      .where(where)
      .orderBy(desc(organizations.createdAt), desc(organizations.id))
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ total: count() }).from(organizations).where(where),
  ])

  return {
    data: rows,
    total: totalRows[0]?.total ?? 0,
    viewerId: session.user.id,
  }
}

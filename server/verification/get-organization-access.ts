import { and, asc, eq, inArray, like } from "drizzle-orm"

import { hasOwnerRole } from "@/lib/auth/role-can"
import { db } from "@/lib/db"
import { members, users } from "@/lib/db/schema"
import {
  type OrganizationAccess,
  resolveOrganizationAccess,
} from "@/lib/verification/trial"

type OwnerVerification = {
  verifiedAt: Date | null
  trialStartedAt: Date | null
}

export async function getOrganizationAccess(
  organizationId: string
): Promise<OrganizationAccess> {
  const accessMap = await getOrganizationsAccess([organizationId])

  return accessMap.get(organizationId) ?? resolveOrganizationAccess(null)
}

export async function getOrganizationsAccess(
  organizationIds: string[]
): Promise<Map<string, OrganizationAccess>> {
  const accessMap = new Map<string, OrganizationAccess>()

  if (organizationIds.length === 0) return accessMap

  const rows = await db
    .select({
      organizationId: members.organizationId,
      role: members.role,
      verifiedAt: users.verifiedAt,
      trialStartedAt: users.trialStartedAt,
    })
    .from(members)
    .innerJoin(users, eq(users.id, members.userId))
    .where(
      and(
        inArray(members.organizationId, organizationIds),
        like(members.role, "%owner%")
      )
    )
    .orderBy(asc(members.createdAt))

  const owners = new Map<string, OwnerVerification>()

  for (const row of rows) {
    if (!hasOwnerRole(row.role) || owners.has(row.organizationId)) continue

    owners.set(row.organizationId, {
      verifiedAt: row.verifiedAt,
      trialStartedAt: row.trialStartedAt,
    })
  }

  for (const organizationId of organizationIds) {
    accessMap.set(
      organizationId,
      resolveOrganizationAccess(owners.get(organizationId) ?? null)
    )
  }

  return accessMap
}

export async function getUserVerification(
  userId: string
): Promise<OwnerVerification | null> {
  const [user] = await db
    .select({
      verifiedAt: users.verifiedAt,
      trialStartedAt: users.trialStartedAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)

  return user ?? null
}

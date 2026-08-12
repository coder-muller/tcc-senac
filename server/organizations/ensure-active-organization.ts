import { and, asc, eq } from "drizzle-orm"

import { auth } from "@/lib/auth/server"
import { db } from "@/lib/db"
import { members, organizations } from "@/lib/db/schema"

async function findNextOrganizationId(userId: string) {
  const [nextOrganization] = await db
    .select({ id: organizations.id })
    .from(members)
    .innerJoin(organizations, eq(members.organizationId, organizations.id))
    .where(eq(members.userId, userId))
    .orderBy(asc(members.createdAt))
    .limit(1)

  return nextOrganization?.id ?? null
}

export async function ensureActiveOrganization(
  userId: string,
  requestHeaders: Headers,
  preferredOrganizationId?: string | null
) {
  if (preferredOrganizationId) {
    const [preferred] = await db
      .select({ id: organizations.id })
      .from(members)
      .innerJoin(organizations, eq(members.organizationId, organizations.id))
      .where(
        and(
          eq(members.userId, userId),
          eq(organizations.id, preferredOrganizationId)
        )
      )
      .limit(1)

    if (preferred) {
      try {
        await auth.api.setActiveOrganization({
          body: { organizationId: preferred.id },
          headers: requestHeaders,
        })
        return preferred.id
      } catch {
        // Fall through to any remaining membership.
      }
    }
  }

  const nextOrganizationId = await findNextOrganizationId(userId)

  if (!nextOrganizationId) {
    return null
  }

  try {
    await auth.api.setActiveOrganization({
      body: { organizationId: nextOrganizationId },
      headers: requestHeaders,
    })
  } catch {
    // Layout repairs active org on the next protected request.
  }

  return nextOrganizationId
}

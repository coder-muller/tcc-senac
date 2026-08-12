"use server"

import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { organizations } from "@/lib/db/schema"

import { getActiveMemberContext } from "./get-active-member"
import type { OrganizationDetails } from "./organization-schema"

export async function getMyOrganization(): Promise<
  { data: OrganizationDetails } | { error: string }
> {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const [organization] = await db
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      logo: organizations.logo,
      createdAt: organizations.createdAt,
    })
    .from(organizations)
    .where(eq(organizations.id, context.data.organizationId))
    .limit(1)

  if (!organization) {
    return { error: "Organização não encontrada" }
  }

  return { data: organization }
}

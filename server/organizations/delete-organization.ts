"use server"

import { asc, eq } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireFreshApiSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { members, organizations } from "@/lib/db/schema"

import { getActiveMemberContext } from "./get-active-member"

export async function deleteOrganization(): Promise<
  | {
      data: {
        organizationId: string
        nextOrganizationId: string | null
      }
    }
  | { error: string }
> {
  const session = await requireFreshApiSession(
    "Por segurança, saia e entre novamente antes de excluir a organização"
  )

  if ("error" in session) {
    return { error: session.error }
  }

  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const requestHeaders = await headers()
  const { organizationId, userId } = context.data

  const hasPermission = await auth.api.hasPermission({
    headers: requestHeaders,
    body: {
      organizationId,
      permissions: { organization: ["delete"] },
    },
  })

  if (!hasPermission.success) {
    return { error: "Você não tem permissão para excluir a organização" }
  }

  try {
    await auth.api.deleteOrganization({
      body: { organizationId },
      headers: requestHeaders,
    })
  } catch {
    return { error: "Não foi possível excluir a organização" }
  }

  const [nextOrganization] = await db
    .select({ id: organizations.id })
    .from(members)
    .innerJoin(organizations, eq(members.organizationId, organizations.id))
    .where(eq(members.userId, userId))
    .orderBy(asc(members.createdAt))
    .limit(1)

  const nextOrganizationId = nextOrganization?.id ?? null

  if (nextOrganizationId) {
    try {
      await auth.api.setActiveOrganization({
        body: { organizationId: nextOrganizationId },
        headers: requestHeaders,
      })
    } catch {
      // Layout repairs active org on the next protected request.
    }
  }

  return { data: { organizationId, nextOrganizationId } }
}

"use server"

import { and, asc, eq } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireFreshApiSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { members, organizations } from "@/lib/db/schema"

import {
  deleteOrganizationSchema,
  type DeleteOrganizationInput,
} from "./organization-schema"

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

async function ensureActiveOrganization(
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

export async function deleteOrganization(
  input: DeleteOrganizationInput
): Promise<
  | {
      data: {
        organizationId: string
        nextOrganizationId: string | null
      }
    }
  | { error: string }
> {
  const parsed = deleteOrganizationSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireFreshApiSession(
    "Por segurança, saia e entre novamente antes de excluir a organização"
  )

  if ("error" in session) {
    return { error: session.error }
  }

  const requestHeaders = await headers()
  const userId = session.user.id
  const { organizationId, confirmation } = parsed.data

  const [organization] = await db
    .select({
      id: organizations.id,
      name: organizations.name,
    })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1)

  if (!organization) {
    return { error: "Organização não encontrada" }
  }

  if (
    confirmation.trim().toLowerCase() !== organization.name.trim().toLowerCase()
  ) {
    return { error: "Confirmação inválida" }
  }

  const [membership] = await db
    .select({ id: members.id })
    .from(members)
    .where(
      and(
        eq(members.organizationId, organizationId),
        eq(members.userId, userId)
      )
    )
    .limit(1)

  if (!membership) {
    return { error: "Você não é membro desta organização" }
  }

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
    await ensureActiveOrganization(userId, requestHeaders, organizationId)
    return { error: "Não foi possível excluir a organização" }
  }

  const nextOrganizationId = await ensureActiveOrganization(
    userId,
    requestHeaders
  )

  return { data: { organizationId, nextOrganizationId } }
}

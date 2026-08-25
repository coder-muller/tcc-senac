"use server"

import { eq } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireApiSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { organizations } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

import { getActiveMemberContext } from "./get-active-member"
import {
  updateOrganizationSchema,
  type OrganizationDetails,
  type UpdateOrganizationInput,
} from "./organization-schema"

export async function updateOrganization(
  input: UpdateOrganizationInput
): Promise<{ data: OrganizationDetails } | { error: string }> {
  const result = updateOrganizationSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireApiSession()

  if ("error" in session) {
    return { error: session.error }
  }

  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const hasPermission = await auth.api.hasPermission({
    headers: await headers(),
    body: {
      organizationId: context.data.organizationId,
      permissions: { organization: ["update"] },
    },
  })

  if (!hasPermission.success) {
    return { error: "Você não tem permissão para atualizar a organização" }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  try {
    const organization = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({
          id: organizations.id,
          name: organizations.name,
          slug: organizations.slug,
          logo: organizations.logo,
          createdAt: organizations.createdAt,
        })
        .from(organizations)
        .where(eq(organizations.id, context.data.organizationId))
        .for("update")
        .limit(1)

      if (!existing) {
        return null
      }

      const [updated] = await tx
        .update(organizations)
        .set({
          name: result.data.name,
          logo: result.data.logo || null,
        })
        .where(eq(organizations.id, context.data.organizationId))
        .returning({
          id: organizations.id,
          name: organizations.name,
          slug: organizations.slug,
          logo: organizations.logo,
          createdAt: organizations.createdAt,
        })

      if (!updated) {
        return null
      }

      await recordAuditLog(tx, {
        organizationId: context.data.organizationId,
        actor,
        action: "organization.update",
        entityType: "organization",
        entityId: updated.id,
        entityLabel: updated.name,
        previous: existing,
        next: updated,
      })

      return updated
    })

    if (!organization) {
      return { error: "Organização não encontrada" }
    }

    return { data: organization }
  } catch (error) {
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    throw error
  }
}

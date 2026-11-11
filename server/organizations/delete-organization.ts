"use server"

import { and, eq } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireFreshApiSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { members, organizations } from "@/lib/db/schema"
import { avatarKeyPrefix } from "@/lib/storage/avatar-policy"
import { deleteObjectsWithPrefix } from "@/lib/storage/objects"
import {
  deleteStorageObjects,
  listOrganizationDocumentStorageKeys,
} from "@/server/documents/delete-customer-objects"

import { ensureActiveOrganization } from "./ensure-active-organization"
import {
  deleteOrganizationSchema,
  type DeleteOrganizationInput,
} from "./organization-schema"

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
    "Por segurança, saia e entre novamente antes de excluir a empresa"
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
    return { error: "Empresa não encontrada" }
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
    return { error: "Você não é membro desta empresa" }
  }

  const hasPermission = await auth.api.hasPermission({
    headers: requestHeaders,
    body: {
      organizationId,
      permissions: { organization: ["delete"] },
    },
  })

  if (!hasPermission.success) {
    return { error: "Você não tem permissão para excluir a empresa" }
  }

  let storageKeys: string[]

  try {
    storageKeys = await listOrganizationDocumentStorageKeys([organizationId])
  } catch {
    return { error: "Não foi possível excluir os documentos da empresa" }
  }

  try {
    await auth.api.deleteOrganization({
      body: { organizationId },
      headers: requestHeaders,
    })
  } catch {
    await ensureActiveOrganization(userId, requestHeaders, organizationId)
    return { error: "Não foi possível excluir a empresa" }
  }

  try {
    await deleteStorageObjects(storageKeys)
  } catch {
    // organization row is already gone; leftover objects are preferable to listed missing files
  }

  try {
    await deleteObjectsWithPrefix(avatarKeyPrefix("orgs", organizationId))
  } catch {
    // same: the logo is unreachable once the row is gone
  }

  const nextOrganizationId = await ensureActiveOrganization(
    userId,
    requestHeaders
  )

  return { data: { organizationId, nextOrganizationId } }
}

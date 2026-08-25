"use server"

import { eq } from "drizzle-orm"
import { headers } from "next/headers"

import { requireFreshPlatformAdmin } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { organizations } from "@/lib/db/schema"
import {
  deleteStorageObjects,
  listOrganizationDocumentStorageKeys,
} from "@/server/documents/delete-customer-objects"
import { ensureActiveOrganization } from "@/server/organizations/ensure-active-organization"

import {
  adminOrganizationIdSchema,
  type AdminOrganizationIdInput,
} from "./admin-schema"

export async function deleteAdminOrganization(
  input: AdminOrganizationIdInput
): Promise<{ data: { success: boolean } } | { error: string }> {
  const parsed = adminOrganizationIdSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireFreshPlatformAdmin(
    "Por segurança, saia e entre novamente antes de excluir uma organização"
  )

  if ("error" in session) {
    return { error: session.error }
  }

  const [organization] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.id, parsed.data.organizationId))
    .limit(1)

  if (!organization) {
    return { error: "Organização não encontrada" }
  }

  let storageKeys: string[]

  try {
    storageKeys = await listOrganizationDocumentStorageKeys([
      parsed.data.organizationId,
    ])
  } catch {
    return { error: "Não foi possível excluir os documentos da organização" }
  }

  try {
    await db
      .delete(organizations)
      .where(eq(organizations.id, parsed.data.organizationId))
  } catch {
    return { error: "Não foi possível excluir a organização" }
  }

  try {
    await deleteStorageObjects(storageKeys)
  } catch {
    // organization row is already gone; leftover objects are preferable to listed missing files
  }

  if (session.session.activeOrganizationId === parsed.data.organizationId) {
    await ensureActiveOrganization(session.user.id, await headers())
  }

  return { data: { success: true } }
}

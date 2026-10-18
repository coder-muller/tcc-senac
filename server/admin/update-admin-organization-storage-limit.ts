"use server"

import { eq } from "drizzle-orm"

import { requireFreshPlatformAdmin } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { organizationSettings, organizations } from "@/lib/db/schema"

import {
  updateAdminStorageLimitSchema,
  type UpdateAdminStorageLimitInput,
} from "./admin-schema"

export async function updateAdminOrganizationStorageLimit(
  input: UpdateAdminStorageLimitInput
): Promise<{ data: { success: boolean } } | { error: string }> {
  const parsed = updateAdminStorageLimitSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireFreshPlatformAdmin(
    "Por segurança, saia e entre novamente antes de alterar o limite"
  )

  if ("error" in session) {
    return { error: session.error }
  }

  const { organizationId, limitBytes } = parsed.data

  const [organization] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1)

  if (!organization) {
    return { error: "Empresa não encontrada" }
  }

  // A limit below current usage only blocks new uploads, so usage is not checked here.
  const now = new Date()

  try {
    await db
      .insert(organizationSettings)
      .values({
        organizationId,
        storageLimitBytes: limitBytes,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: organizationSettings.organizationId,
        set: { storageLimitBytes: limitBytes, updatedAt: now },
      })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível atualizar o limite de armazenamento" }
  }
}

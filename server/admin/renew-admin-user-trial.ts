"use server"

import { and, eq, like } from "drizzle-orm"

import { hasOwnerRole } from "@/lib/auth/role-can"
import { requireFreshPlatformAdmin } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { members, users } from "@/lib/db/schema"

import { adminUserIdSchema, type AdminUserIdInput } from "./admin-schema"

export async function renewAdminUserTrial(
  input: AdminUserIdInput
): Promise<{ data: { success: boolean } } | { error: string }> {
  const parsed = adminUserIdSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireFreshPlatformAdmin(
    "Por segurança, saia e entre novamente antes de renovar o teste de um usuário"
  )

  if ("error" in session) {
    return { error: session.error }
  }

  const [user] = await db
    .select({ id: users.id, verifiedAt: users.verifiedAt })
    .from(users)
    .where(eq(users.id, parsed.data.userId))
    .limit(1)

  if (!user) {
    return { error: "Usuário não encontrado" }
  }

  if (user.verifiedAt) {
    return { error: "Este usuário já está verificado" }
  }

  const ownerRows = await db
    .select({ role: members.role })
    .from(members)
    .where(
      and(eq(members.userId, parsed.data.userId), like(members.role, "%owner%"))
    )
  const ownsOrganization = ownerRows.some((row) => hasOwnerRole(row.role))

  try {
    // With an organization, the 7 days restart now. Without one, the trial is
    // handed back and starts when the next organization is created.
    await db
      .update(users)
      .set({ trialStartedAt: ownsOrganization ? new Date() : null })
      .where(eq(users.id, parsed.data.userId))

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível renovar o teste" }
  }
}

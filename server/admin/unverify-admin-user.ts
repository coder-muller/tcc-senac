"use server"

import { eq } from "drizzle-orm"

import { requireFreshPlatformAdmin } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"

import { adminUserIdSchema, type AdminUserIdInput } from "./admin-schema"

export async function unverifyAdminUser(
  input: AdminUserIdInput
): Promise<{ data: { success: boolean } } | { error: string }> {
  const parsed = adminUserIdSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireFreshPlatformAdmin(
    "Por segurança, saia e entre novamente antes de remover a verificação de um usuário"
  )

  if ("error" in session) {
    return { error: session.error }
  }

  if (parsed.data.userId === session.user.id) {
    return { error: "Você não pode remover a sua própria verificação" }
  }

  const [user] = await db
    .select({ id: users.id, verifiedAt: users.verifiedAt })
    .from(users)
    .where(eq(users.id, parsed.data.userId))
    .limit(1)

  if (!user) {
    return { error: "Usuário não encontrado" }
  }

  if (!user.verifiedAt) {
    return { error: "Este usuário não está verificado" }
  }

  try {
    // trialStartedAt is intentionally left untouched: the trial stays spent.
    await db
      .update(users)
      .set({ verifiedAt: null })
      .where(eq(users.id, parsed.data.userId))

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível remover a verificação" }
  }
}

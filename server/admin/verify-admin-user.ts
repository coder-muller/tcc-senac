"use server"

import { eq } from "drizzle-orm"

import { requireFreshPlatformAdmin } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"

import { adminUserIdSchema, type AdminUserIdInput } from "./admin-schema"

export async function verifyAdminUser(
  input: AdminUserIdInput
): Promise<{ data: { success: boolean } } | { error: string }> {
  const parsed = adminUserIdSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireFreshPlatformAdmin(
    "Por segurança, saia e entre novamente antes de verificar um usuário"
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

  try {
    await db
      .update(users)
      .set({ verifiedAt: new Date() })
      .where(eq(users.id, parsed.data.userId))

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível verificar o usuário" }
  }
}

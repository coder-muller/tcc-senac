"use server"

import { eq } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireFreshPlatformAdmin } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"

import { adminUserIdSchema, type AdminUserIdInput } from "./admin-schema"

export async function unbanAdminUser(
  input: AdminUserIdInput
): Promise<{ data: { success: boolean } } | { error: string }> {
  const parsed = adminUserIdSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireFreshPlatformAdmin(
    "Por segurança, saia e entre novamente antes de desbanir um usuário"
  )

  if ("error" in session) {
    return { error: session.error }
  }

  if (parsed.data.userId === session.user.id) {
    return { error: "Você não pode alterar o próprio banimento" }
  }

  const [user] = await db
    .select({ id: users.id, banned: users.banned })
    .from(users)
    .where(eq(users.id, parsed.data.userId))
    .limit(1)

  if (!user) {
    return { error: "Usuário não encontrado" }
  }

  if (!user.banned) {
    return { error: "Este usuário não está banido" }
  }

  try {
    await auth.api.unbanUser({
      headers: await headers(),
      body: { userId: parsed.data.userId },
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível desbanir o usuário" }
  }
}

"use server"

import { eq } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { isPlatformAdmin } from "@/lib/auth/role-can"
import { requireFreshPlatformAdmin } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"

import { adminUserIdSchema, type AdminUserIdInput } from "./admin-schema"

export async function banAdminUser(
  input: AdminUserIdInput
): Promise<{ data: { success: boolean } } | { error: string }> {
  const parsed = adminUserIdSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireFreshPlatformAdmin(
    "Por segurança, saia e entre novamente antes de banir um usuário"
  )

  if ("error" in session) {
    return { error: session.error }
  }

  if (parsed.data.userId === session.user.id) {
    return { error: "Você não pode banir a si mesmo" }
  }

  const [user] = await db
    .select({ id: users.id, role: users.role, banned: users.banned })
    .from(users)
    .where(eq(users.id, parsed.data.userId))
    .limit(1)

  if (!user) {
    return { error: "Usuário não encontrado" }
  }

  // Platform admins cannot act on each other.
  if (isPlatformAdmin(user)) {
    return { error: "Não é possível banir outro administrador" }
  }

  if (user.banned) {
    return { error: "Este usuário já está banido" }
  }

  try {
    await auth.api.banUser({
      headers: await headers(),
      body: { userId: parsed.data.userId },
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível banir o usuário" }
  }
}

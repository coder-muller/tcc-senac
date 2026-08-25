"use server"

import { eq } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireFreshPlatformAdmin } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"
import { deleteOwnedOrganizations } from "@/server/account/delete-owned-organizations"

import { adminUserIdSchema, type AdminUserIdInput } from "./admin-schema"

export async function deleteAdminUser(
  input: AdminUserIdInput
): Promise<{ data: { success: boolean } } | { error: string }> {
  const parsed = adminUserIdSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireFreshPlatformAdmin(
    "Por segurança, saia e entre novamente antes de excluir um usuário"
  )

  if ("error" in session) {
    return { error: session.error }
  }

  if (parsed.data.userId === session.user.id) {
    return { error: "Você não pode excluir a si mesmo" }
  }

  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, parsed.data.userId))
    .limit(1)

  if (!user) {
    return { error: "Usuário não encontrado" }
  }

  try {
    await deleteOwnedOrganizations(parsed.data.userId)
  } catch {
    return { error: "Não foi possível excluir as organizações do usuário" }
  }

  try {
    await auth.api.removeUser({
      headers: await headers(),
      body: { userId: parsed.data.userId },
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível excluir o usuário" }
  }
}

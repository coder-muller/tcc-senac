"use server"

import { eq } from "drizzle-orm"

import { isPlatformAdmin } from "@/lib/auth/role-can"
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
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.id, parsed.data.userId))
    .limit(1)

  if (!user) {
    return { error: "Usuário não encontrado" }
  }

  // Platform admins cannot act on each other.
  if (isPlatformAdmin(user)) {
    return { error: "Não é possível excluir outro administrador" }
  }

  try {
    await deleteOwnedOrganizations(parsed.data.userId, { deleteUser: true })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível excluir o usuário" }
  }
}

"use server"

import { and, eq } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireApiSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { sessions } from "@/lib/db/schema"

import { revokeSessionSchema, type RevokeSessionInput } from "./account-schema"

export async function revokeSession(
  input: RevokeSessionInput
): Promise<{ data: { success: boolean } } | { error: string }> {
  const parsed = revokeSessionSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireApiSession()

  if ("error" in session) {
    return { error: session.error }
  }

  if (parsed.data.id === session.session.id) {
    return { error: "Não é possível desconectar a sessão atual" }
  }

  try {
    // The token never reaches the client: resolve it here, scoped to the caller.
    const [target] = await db
      .select({ token: sessions.token })
      .from(sessions)
      .where(
        and(
          eq(sessions.id, parsed.data.id),
          eq(sessions.userId, session.user.id)
        )
      )
      .limit(1)

    if (!target) {
      return { error: "Sessão não encontrada" }
    }

    await auth.api.revokeSession({
      headers: await headers(),
      body: { token: target.token },
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível desconectar a sessão" }
  }
}

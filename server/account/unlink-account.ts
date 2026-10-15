"use server"

import { eq } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireFreshApiSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { accounts } from "@/lib/db/schema"

import { unlinkAccountSchema, type UnlinkAccountInput } from "./account-schema"

export async function unlinkAccount(
  input: UnlinkAccountInput
): Promise<{ data: { success: boolean } } | { error: string }> {
  const parsed = unlinkAccountSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireFreshApiSession(
    "Por segurança, entre novamente antes de desconectar um método"
  )

  if ("error" in session) {
    return { error: session.error }
  }

  try {
    const linked = await db
      .select({ id: accounts.id })
      .from(accounts)
      .where(eq(accounts.userId, session.user.id))

    if (linked.length <= 1) {
      return { error: "Conecte outro método antes de desconectar este" }
    }

    await auth.api.unlinkAccount({
      headers: await headers(),
      body: { providerId: parsed.data.providerId },
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível desconectar o método" }
  }
}

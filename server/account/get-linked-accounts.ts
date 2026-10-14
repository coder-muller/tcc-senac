"use server"

import { asc, eq } from "drizzle-orm"

import { requireApiSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { accounts } from "@/lib/db/schema"

import type { LinkedAccount } from "./account-schema"

export async function getLinkedAccounts(): Promise<
  { data: LinkedAccount[] } | { error: string }
> {
  const session = await requireApiSession()

  if ("error" in session) {
    return { error: session.error }
  }

  try {
    const data = await db
      .select({
        id: accounts.id,
        providerId: accounts.providerId,
        createdAt: accounts.createdAt,
      })
      .from(accounts)
      .where(eq(accounts.userId, session.user.id))
      .orderBy(asc(accounts.createdAt))

    return { data }
  } catch {
    return { error: "Não foi possível carregar os métodos de login" }
  }
}

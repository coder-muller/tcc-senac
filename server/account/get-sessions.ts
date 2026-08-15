"use server"

import { and, desc, eq, gt } from "drizzle-orm"

import { requireApiSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { sessions } from "@/lib/db/schema"

import type { AccountSession } from "./account-schema"

export async function getSessions(): Promise<
  { data: AccountSession[] } | { error: string }
> {
  const session = await requireApiSession()

  if ("error" in session) {
    return { error: session.error }
  }

  try {
    const rows = await db
      .select({
        token: sessions.token,
        createdAt: sessions.createdAt,
        updatedAt: sessions.updatedAt,
        expiresAt: sessions.expiresAt,
        ipAddress: sessions.ipAddress,
        userAgent: sessions.userAgent,
      })
      .from(sessions)
      .where(
        and(
          eq(sessions.userId, session.user.id),
          gt(sessions.expiresAt, new Date())
        )
      )
      .orderBy(desc(sessions.updatedAt))

    const data: AccountSession[] = rows
      .map((item) => ({
        token: item.token,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        expiresAt: item.expiresAt,
        ipAddress: item.ipAddress ?? null,
        userAgent: item.userAgent ?? null,
        isCurrent: item.token === session.session.token,
      }))
      .sort((a, b) => {
        if (a.isCurrent !== b.isCurrent) {
          return a.isCurrent ? -1 : 1
        }

        return b.updatedAt.getTime() - a.updatedAt.getTime()
      })

    return { data }
  } catch {
    return { error: "Não foi possível carregar as sessões" }
  }
}

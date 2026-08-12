"use server"

import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireApiSession } from "@/lib/auth/session"

import type { AccountSession } from "./account-schema"

export async function getSessions(): Promise<
  { data: AccountSession[] } | { error: string }
> {
  const session = await requireApiSession()

  if ("error" in session) {
    return { error: session.error }
  }

  try {
    const sessions = await auth.api.listSessions({
      headers: await headers(),
    })

    const data: AccountSession[] = sessions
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

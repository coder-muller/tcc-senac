import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"

import { SESSION_FRESH_AGE } from "@/lib/auth/fresh-age"
import { isPlatformAdmin } from "@/lib/auth/role-can"
import { auth } from "@/lib/auth/server"

export type SessionData = typeof auth.$Infer.Session

/** Deduplicated per request: layout, page and action guards share one lookup. */
export const getSession = cache(async (): Promise<SessionData | null> => {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  return session ?? null
})

export async function requireSession(): Promise<SessionData> {
  const session = await getSession()

  if (!session) {
    redirect("/sign-in")
  }

  return session
}

/** For server actions, which return an error instead of redirecting. */
export async function requireApiSession(): Promise<
  SessionData | { error: string }
> {
  const session = await getSession()

  return session ?? { error: "Não autorizado" }
}

export async function requirePlatformAdmin(): Promise<
  SessionData | { error: string }
> {
  const session = await requireApiSession()

  if ("error" in session) {
    return session
  }

  if (!isPlatformAdmin(session.user)) {
    return { error: "Não autorizado" }
  }

  return session
}

export function isFreshSession(session: SessionData): boolean {
  const freshAge = auth.options.session?.freshAge ?? SESSION_FRESH_AGE
  const createdAt = new Date(session.session.createdAt).getTime()

  return Date.now() - createdAt < freshAge * 1000
}

/**
 * For destructive server actions: a still-valid but old session is not enough,
 * the user has to have signed in recently.
 */
export async function requireFreshApiSession(
  staleMessage = "Por segurança, entre novamente antes de continuar"
): Promise<SessionData | { error: string }> {
  const session = await requireApiSession()

  if ("error" in session) {
    return session
  }

  if (!isFreshSession(session)) {
    return { error: staleMessage }
  }

  return session
}

export async function requireOwnFreshApiSession(
  staleMessage?: string
): Promise<SessionData | { error: string }> {
  const session = await requireFreshApiSession(staleMessage)

  if ("error" in session) {
    return session
  }

  return session
}

export async function requireOwnApiSession(): Promise<
  SessionData | { error: string }
> {
  const session = await requireApiSession()

  if ("error" in session) {
    return session
  }

  return session
}

export async function requireFreshPlatformAdmin(
  staleMessage = "Por segurança, entre novamente antes de continuar"
): Promise<SessionData | { error: string }> {
  const session = await requireFreshApiSession(staleMessage)

  if ("error" in session) {
    return session
  }

  if (!isPlatformAdmin(session.user)) {
    return { error: "Não autorizado" }
  }

  return session
}

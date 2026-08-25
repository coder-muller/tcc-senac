import { headers } from "next/headers"

import { requireApiSession } from "@/lib/auth/session"

export type AuditActor = {
  userId: string
  name: string
  email: string
  role: string
  image: string | null
  sessionId: string
  impersonatedBy: string | null
  ipAddress: string | null
  userAgent: string | null
}

function firstForwardedIp(value: string | null): string | null {
  if (!value) {
    return null
  }

  const [first] = value.split(",")
  const trimmed = first?.trim()

  return trimmed || null
}

export async function getAuditActor(
  role: string
): Promise<AuditActor | { error: string }> {
  const session = await requireApiSession()

  if ("error" in session) {
    return session
  }

  const headerList = await headers()
  const ipAddress =
    firstForwardedIp(headerList.get("x-forwarded-for")) ??
    headerList.get("x-real-ip")?.trim() ??
    session.session.ipAddress ??
    null
  const userAgent =
    headerList.get("user-agent")?.trim() || session.session.userAgent || null

  return {
    userId: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role,
    image: session.user.image ?? null,
    sessionId: session.session.id,
    impersonatedBy: session.session.impersonatedBy ?? null,
    ipAddress: ipAddress || null,
    userAgent: userAgent || null,
  }
}

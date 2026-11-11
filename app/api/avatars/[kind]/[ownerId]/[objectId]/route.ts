import { and, eq, gt, sql } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"

import { isPlatformAdmin } from "@/lib/auth/role-can"
import { getSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { invitations, members, organizations, users } from "@/lib/db/schema"
import {
  AVATAR_URL_EXPIRES_IN_SECONDS,
  avatarSigningWindow,
  buildAvatarKey,
  buildAvatarUrl,
  parseAvatarUrl,
  type ParsedAvatar,
} from "@/lib/storage/avatar-policy"
import { createPresignedAvatarGetUrl } from "@/lib/storage/objects"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Viewer = { id: string; email: string; role?: string | null }

async function canViewUser(viewer: Viewer, ownerId: string) {
  if (viewer.id === ownerId) {
    return true
  }

  const ownerMembers = alias(members, "owner_members")
  const [shared] = await db
    .select({ id: members.id })
    .from(members)
    .innerJoin(
      ownerMembers,
      eq(ownerMembers.organizationId, members.organizationId)
    )
    .where(and(eq(members.userId, viewer.id), eq(ownerMembers.userId, ownerId)))
    .limit(1)

  return Boolean(shared)
}

async function canViewOrganization(viewer: Viewer, organizationId: string) {
  const [[member], [invitation]] = await Promise.all([
    db
      .select({ id: members.id })
      .from(members)
      .where(
        and(
          eq(members.organizationId, organizationId),
          eq(members.userId, viewer.id)
        )
      )
      .limit(1),
    db
      .select({ id: invitations.id })
      .from(invitations)
      .where(
        and(
          eq(invitations.organizationId, organizationId),
          sql`lower(${invitations.email}) = ${viewer.email.toLowerCase()}`,
          eq(invitations.status, "pending"),
          gt(invitations.expiresAt, new Date())
        )
      )
      .limit(1),
  ])

  return Boolean(member ?? invitation)
}

async function currentValue(avatar: ParsedAvatar) {
  if (avatar.kind === "users") {
    const [row] = await db
      .select({ value: users.image })
      .from(users)
      .where(eq(users.id, avatar.ownerId))
      .limit(1)

    return row?.value ?? null
  }

  const [row] = await db
    .select({ value: organizations.logo })
    .from(organizations)
    .where(eq(organizations.id, avatar.ownerId))
    .limit(1)

  return row?.value ?? null
}

export async function GET(
  _request: Request,
  {
    params,
  }: { params: Promise<{ kind: string; ownerId: string; objectId: string }> }
) {
  const session = await getSession()

  if (!session) {
    return Response.json({ error: "Não autorizado" }, { status: 401 })
  }

  const { kind, ownerId, objectId } = await params
  const avatar = parseAvatarUrl(`/api/avatars/${kind}/${ownerId}/${objectId}`)

  if (!avatar) {
    return Response.json({ error: "Não encontrado" }, { status: 404 })
  }

  const viewer = session.user
  const [allowed, value] = await Promise.all([
    isPlatformAdmin(viewer)
      ? true
      : avatar.kind === "users"
        ? canViewUser(viewer, avatar.ownerId)
        : canViewOrganization(viewer, avatar.ownerId),
    currentValue(avatar),
  ])

  if (!allowed) {
    return Response.json({ error: "Sem permissão" }, { status: 403 })
  }

  // Only the object the row points to is served, never an older upload.
  if (value !== buildAvatarUrl(avatar)) {
    return Response.json({ error: "Não encontrado" }, { status: 404 })
  }

  const { signingDate, maxAge } = avatarSigningWindow()
  const location = await createPresignedAvatarGetUrl({
    key: buildAvatarKey(avatar),
    signingDate,
    expiresIn: AVATAR_URL_EXPIRES_IN_SECONDS,
  })

  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      "Cache-Control": `private, max-age=${maxAge}`,
    },
  })
}

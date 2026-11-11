import { eq } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireApiSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { organizations, users } from "@/lib/db/schema"
import {
  avatarKindForTarget,
  buildAvatarKey,
  parseAvatarUrl,
  type AvatarKind,
  type AvatarTarget,
} from "@/lib/storage/avatar-policy"
import { deleteObject } from "@/lib/storage/objects"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"

export type AvatarOwner = {
  target: AvatarTarget
  kind: AvatarKind
  ownerId: string
  /** Member role in the active organization; only set for the organization. */
  role: string | null
}

export async function resolveAvatarOwner(
  target: AvatarTarget
): Promise<{ data: AvatarOwner } | { error: string }> {
  if (target === "user") {
    const session = await requireApiSession()

    if ("error" in session) {
      return { error: session.error }
    }

    return {
      data: {
        target,
        kind: avatarKindForTarget(target),
        ownerId: session.user.id,
        role: null,
      },
    }
  }

  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const hasPermission = await auth.api.hasPermission({
    headers: await headers(),
    body: {
      organizationId: context.data.organizationId,
      permissions: { organization: ["update"] },
    },
  })

  if (!hasPermission.success) {
    return { error: "Você não tem permissão para atualizar a empresa" }
  }

  return {
    data: {
      target,
      kind: avatarKindForTarget(target),
      ownerId: context.data.organizationId,
      role: context.data.member.role,
    },
  }
}

/** Best effort: a leftover object is harmless, nothing links to it anymore. */
export async function deleteAvatarObject(
  value: string | null,
  owner: Pick<AvatarOwner, "kind" | "ownerId">
) {
  const avatar = parseAvatarUrl(value)

  if (
    !avatar ||
    avatar.kind !== owner.kind ||
    avatar.ownerId !== owner.ownerId
  ) {
    return
  }

  try {
    await deleteObject(buildAvatarKey(avatar))
  } catch {
    // unreferenced object; deleting the owner clears the prefix
  }
}

const organizationColumns = {
  id: organizations.id,
  name: organizations.name,
  slug: organizations.slug,
  logo: organizations.logo,
  createdAt: organizations.createdAt,
}

/**
 * Writes the new value (null clears it), records the organization audit log
 * and drops the object the previous value pointed to.
 */
export async function commitAvatar(
  owner: AvatarOwner,
  value: string | null
): Promise<{ data: { previous: string | null } } | { error: string }> {
  const actor =
    owner.target === "organization" && owner.role
      ? await getAuditActor(owner.role)
      : null

  if (actor && "error" in actor) {
    return actor
  }

  const outcome = await db.transaction(async (tx) => {
    if (owner.target === "user") {
      const [existing] = await tx
        .select({ image: users.image })
        .from(users)
        .where(eq(users.id, owner.ownerId))
        .for("update")
        .limit(1)

      if (!existing) {
        return null
      }

      await tx
        .update(users)
        .set({ image: value })
        .where(eq(users.id, owner.ownerId))

      return { previous: existing.image, audit: null }
    }

    const [existing] = await tx
      .select(organizationColumns)
      .from(organizations)
      .where(eq(organizations.id, owner.ownerId))
      .for("update")
      .limit(1)

    if (!existing) {
      return null
    }

    const [updated] = await tx
      .update(organizations)
      .set({ logo: value })
      .where(eq(organizations.id, owner.ownerId))
      .returning(organizationColumns)

    if (!updated) {
      return null
    }

    return { previous: existing.logo, audit: { existing, updated } }
  })

  if (!outcome) {
    return {
      error:
        owner.target === "user"
          ? "Usuário não encontrado"
          : "Empresa não encontrada",
    }
  }

  if (actor && outcome.audit) {
    await tryRecordAuditLog({
      organizationId: owner.ownerId,
      actor,
      action: "organization.update",
      entityType: "organization",
      entityId: outcome.audit.updated.id,
      entityLabel: outcome.audit.updated.name,
      previous: outcome.audit.existing,
      next: outcome.audit.updated,
    })
  }

  if (outcome.previous !== value) {
    await deleteAvatarObject(outcome.previous, owner)
  }

  return { data: { previous: outcome.previous } }
}

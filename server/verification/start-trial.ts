import { and, eq, isNull, like, notExists } from "drizzle-orm"

import { db } from "@/lib/db"
import { members, users } from "@/lib/db/schema"

/** Claims the one trial an unverified user ever gets. Returns false when it was already claimed or the user is verified. */
export async function startTrial(userId: string): Promise<boolean> {
  const claimed = await db
    .update(users)
    .set({ trialStartedAt: new Date() })
    .where(
      and(
        eq(users.id, userId),
        isNull(users.trialStartedAt),
        isNull(users.verifiedAt)
      )
    )
    .returning({ id: users.id })

  return claimed.length > 0
}

/** Hands a claimed trial back when no organization came out of the claim. */
export async function releaseTrial(userId: string): Promise<void> {
  await db
    .update(users)
    .set({ trialStartedAt: null })
    .where(
      and(
        eq(users.id, userId),
        isNull(users.verifiedAt),
        notExists(
          db
            .select({ id: members.id })
            .from(members)
            .where(
              and(eq(members.userId, userId), like(members.role, "%owner%"))
            )
        )
      )
    )
}

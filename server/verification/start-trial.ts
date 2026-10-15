import { and, eq, isNull } from "drizzle-orm"

import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"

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

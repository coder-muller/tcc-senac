import { eq, sql, sum } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments, organizationSettings } from "@/lib/db/schema"
import { DEFAULT_STORAGE_LIMIT_BYTES } from "@/lib/storage/storage-limit"

export type StorageQuota = {
  usedBytes: number
  limitBytes: number
}

type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0]

export async function getStorageQuota(
  organizationId: string,
  executor: Executor = db
): Promise<StorageQuota> {
  const [[usage], [settings]] = await Promise.all([
    executor
      .select({ usedBytes: sum(customerDocuments.sizeBytes) })
      .from(customerDocuments)
      .where(eq(customerDocuments.organizationId, organizationId)),
    executor
      .select({ limitBytes: organizationSettings.storageLimitBytes })
      .from(organizationSettings)
      .where(eq(organizationSettings.organizationId, organizationId))
      .limit(1),
  ])

  const usedBytes = Number(usage?.usedBytes ?? 0)

  return {
    usedBytes: Number.isFinite(usedBytes) && usedBytes > 0 ? usedBytes : 0,
    // Organizations created before the settings row existed fall back to the default.
    limitBytes: settings?.limitBytes ?? DEFAULT_STORAGE_LIMIT_BYTES,
  }
}

/** Serializes uploads of one organization so parallel files can't share the same free space. */
export async function lockStorageQuota(
  organizationId: string,
  executor: Executor
) {
  await executor.execute(
    sql`select pg_advisory_xact_lock(hashtext(${`storage:${organizationId}`}))`
  )
}

import { eq, sum } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments, organizationSettings } from "@/lib/db/schema"
import { DEFAULT_STORAGE_LIMIT_BYTES } from "@/lib/storage/storage-limit"

export type StorageQuota = {
  usedBytes: number
  limitBytes: number
}

export async function getStorageQuota(
  organizationId: string
): Promise<StorageQuota> {
  const [[usage], [settings]] = await Promise.all([
    db
      .select({ usedBytes: sum(customerDocuments.sizeBytes) })
      .from(customerDocuments)
      .where(eq(customerDocuments.organizationId, organizationId)),
    db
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

import { db } from "@/lib/db"
import { categories } from "@/lib/db/schema"

import {
  DEFAULT_CATEGORY_NAME,
  DEFAULT_CATEGORY_NAMES,
} from "./category-schema"

export async function insertDefaultCategories(organizationId: string) {
  const now = new Date()

  await db.insert(categories).values(
    DEFAULT_CATEGORY_NAMES.map((name) => ({
      id: crypto.randomUUID(),
      organizationId,
      name,
      isDefault: name === DEFAULT_CATEGORY_NAME,
      createdAt: now,
      updatedAt: now,
    }))
  )
}

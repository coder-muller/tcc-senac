import { inArray } from "drizzle-orm"

import { db } from "@/lib/db"
import { organizations } from "@/lib/db/schema"

const SLUG_SUFFIXES = ["hq", "app", "team", "cloud"]

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
}

export async function generateUniqueSlug(name: string): Promise<string> {
  const base = slugify(name) || "organizacao"

  const candidates = [
    base,
    ...SLUG_SUFFIXES.map((suffix) => `${base}-${suffix}`),
    ...Array.from({ length: 98 }, (_, i) => `${base}-${i + 2}`),
  ]

  const taken = await db
    .select({ slug: organizations.slug })
    .from(organizations)
    .where(inArray(organizations.slug, candidates))

  const takenSet = new Set(taken.map((org) => org.slug))

  const available = candidates.find((candidate) => !takenSet.has(candidate))

  return available ?? `${base}-${Date.now().toString(36)}`
}

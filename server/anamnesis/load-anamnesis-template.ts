import { asc, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import {
  anamnesisQuestions,
  anamnesisSections,
  anamnesisSettings,
} from "@/lib/db/schema"

import type { AnamnesisSection, AnamnesisTemplate } from "./anamnesis-schema"

/**
 * Loads the org template as a section tree, ordered by position. Archived rows
 * are only included for the settings editor; the fill form and the printable
 * sheet always read the active template.
 */
export async function loadAnamnesisTemplate(
  organizationId: string,
  options: { includeArchived?: boolean } = {}
): Promise<AnamnesisTemplate> {
  const includeArchived = options.includeArchived ?? false

  const [sectionRows, questionRows, settingsRow] = await Promise.all([
    db
      .select({
        id: anamnesisSections.id,
        title: anamnesisSections.title,
        position: anamnesisSections.position,
        archivedAt: anamnesisSections.archivedAt,
      })
      .from(anamnesisSections)
      .where(eq(anamnesisSections.organizationId, organizationId))
      .orderBy(asc(anamnesisSections.position), asc(anamnesisSections.id)),
    db
      .select({
        id: anamnesisQuestions.id,
        sectionId: anamnesisQuestions.sectionId,
        label: anamnesisQuestions.label,
        type: anamnesisQuestions.type,
        position: anamnesisQuestions.position,
        archivedAt: anamnesisQuestions.archivedAt,
      })
      .from(anamnesisQuestions)
      .where(eq(anamnesisQuestions.organizationId, organizationId))
      .orderBy(asc(anamnesisQuestions.position), asc(anamnesisQuestions.id)),
    db
      .select({
        termEnabled: anamnesisSettings.termEnabled,
        termText: anamnesisSettings.termText,
        city: anamnesisSettings.city,
      })
      .from(anamnesisSettings)
      .where(eq(anamnesisSettings.organizationId, organizationId))
      .limit(1)
      .then((rows) => rows[0]),
  ])

  const sections: AnamnesisSection[] = sectionRows
    .filter((section) => includeArchived || section.archivedAt === null)
    .map((section) => ({
      ...section,
      questions: questionRows.filter(
        (question) =>
          question.sectionId === section.id &&
          (includeArchived || question.archivedAt === null)
      ),
    }))

  return {
    sections,
    term: {
      termEnabled: settingsRow?.termEnabled ?? true,
      termText: settingsRow?.termText ?? "",
      city: settingsRow?.city ?? "",
    },
  }
}

/** Kept so callers can assert an empty template before seeding. */
export async function anamnesisTemplateIsEmpty(organizationId: string) {
  const [row] = await db
    .select({ id: anamnesisSections.id })
    .from(anamnesisSections)
    .where(eq(anamnesisSections.organizationId, organizationId))
    .limit(1)

  return !row
}

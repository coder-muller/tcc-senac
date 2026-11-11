import { relations } from "drizzle-orm"
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core"

import type {
  AnamnesisAnswers,
  AnamnesisQuestionType,
} from "@/server/anamnesis/anamnesis-schema"

import { organizations, users } from "./auth"
import { customers } from "./customers"

export const anamnesisSections = pgTable(
  "anamnesis_sections",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    position: integer("position").notNull(),
    archivedAt: timestamp("archived_at"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("anamnesis_sections_organizationId_position_idx").on(
      table.organizationId,
      table.position
    ),
  ]
)

export type AnamnesisSectionRow = typeof anamnesisSections.$inferSelect

export const anamnesisQuestions = pgTable(
  "anamnesis_questions",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    sectionId: text("section_id")
      .notNull()
      .references(() => anamnesisSections.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    type: text("type").$type<AnamnesisQuestionType>().notNull(),
    position: integer("position").notNull(),
    archivedAt: timestamp("archived_at"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("anamnesis_questions_sectionId_position_idx").on(
      table.sectionId,
      table.position
    ),
    index("anamnesis_questions_organizationId_idx").on(table.organizationId),
  ]
)

export type AnamnesisQuestionRow = typeof anamnesisQuestions.$inferSelect

export const anamnesisSettings = pgTable("anamnesis_settings", {
  organizationId: text("organization_id")
    .primaryKey()
    .references(() => organizations.id, { onDelete: "cascade" }),
  termEnabled: boolean("term_enabled").default(true).notNull(),
  termText: text("term_text").default("").notNull(),
  city: text("city").default("").notNull(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at")
    .$onUpdate(() => new Date())
    .notNull(),
})

export type AnamnesisSettingsRow = typeof anamnesisSettings.$inferSelect

export const customerAnamnesis = pgTable(
  "customer_anamnesis",
  {
    customerId: text("customer_id")
      .primaryKey()
      .references(() => customers.id, { onDelete: "cascade" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    answers: jsonb("answers").$type<AnamnesisAnswers>().default({}).notNull(),
    updatedByUserId: text("updated_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("customer_anamnesis_organizationId_idx").on(table.organizationId),
    index("customer_anamnesis_updatedByUserId_idx").on(table.updatedByUserId),
  ]
)

export type CustomerAnamnesisRow = typeof customerAnamnesis.$inferSelect

export const anamnesisSectionsRelations = relations(
  anamnesisSections,
  ({ one, many }) => ({
    organization: one(organizations, {
      fields: [anamnesisSections.organizationId],
      references: [organizations.id],
    }),
    questions: many(anamnesisQuestions),
  })
)

export const anamnesisQuestionsRelations = relations(
  anamnesisQuestions,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [anamnesisQuestions.organizationId],
      references: [organizations.id],
    }),
    section: one(anamnesisSections, {
      fields: [anamnesisQuestions.sectionId],
      references: [anamnesisSections.id],
    }),
  })
)

export const anamnesisSettingsRelations = relations(
  anamnesisSettings,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [anamnesisSettings.organizationId],
      references: [organizations.id],
    }),
  })
)

export const customerAnamnesisRelations = relations(
  customerAnamnesis,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [customerAnamnesis.organizationId],
      references: [organizations.id],
    }),
    customer: one(customers, {
      fields: [customerAnamnesis.customerId],
      references: [customers.id],
    }),
    updatedBy: one(users, {
      fields: [customerAnamnesis.updatedByUserId],
      references: [users.id],
    }),
  })
)

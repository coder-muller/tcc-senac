import { z } from "zod"

/** Trigram only becomes selective at three characters, but two still answers
 *  usefully on small tables — below that every row matches and nothing is
 *  worth showing. */
export const MIN_SEARCH_LENGTH = 2

export const searchGroupKeys = [
  "customers",
  "events",
  "transactions",
  "history",
  "documents",
  "categories",
  "members",
] as const

export type SearchGroupKey = (typeof searchGroupKeys)[number]

export const SEARCH_GROUP_LABEL: Record<SearchGroupKey, string> = {
  customers: "Clientes",
  events: "Eventos",
  transactions: "Transações",
  history: "Histórico",
  documents: "Documentos",
  categories: "Categorias",
  members: "Membros",
}

/** How many rows each group shows before it offers its own screen. */
export const SEARCH_GROUP_PREVIEW = 5

/** Page size once a single group owns the palette. */
export const SEARCH_PAGE_SIZE = 20

export type SearchHit = {
  id: string
  title: string
  subtitle: string | null
  meta: string | null
  href: string
}

export type SearchGroupResult = {
  key: SearchGroupKey
  total: number
  items: SearchHit[]
}

const term = z
  .string()
  .trim()
  .min(MIN_SEARCH_LENGTH, "Digite ao menos dois caracteres")
  .max(120, "Busca muito longa")

export const searchEverythingSchema = z.object({ term })

export const searchGroupSchema = z.object({
  term,
  group: z.enum(searchGroupKeys),
  page: z.number().int().min(1).default(1),
})

export type SearchEverythingInput = z.infer<typeof searchEverythingSchema>
export type SearchGroupInput = z.input<typeof searchGroupSchema>

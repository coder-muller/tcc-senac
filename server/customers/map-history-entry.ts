import {
  normalizeHistoryTooth,
  REMOVED_HISTORY_AUTHOR_NAME,
  type CustomerHistoryAuthor,
  type CustomerHistoryEntry,
  type HistoryAttachment,
} from "./customer-history-schema"

type HistoryRow = {
  id: string
  customerId: string
  description: string
  occurredOn: string
  toothFdi: string | null
  toothSurfaces: string[] | null
  createdAt: Date
  updatedAt: Date
  authorId: string | null
  authorName: string | null
  authorImage: string | null
}

export function mapHistoryAuthor(input: {
  id: string | null
  name: string | null
  image: string | null
}): CustomerHistoryAuthor {
  return {
    id: input.id,
    name: input.name ?? REMOVED_HISTORY_AUTHOR_NAME,
    image: input.image,
  }
}

export function mapHistoryEntry(
  row: HistoryRow,
  attachments: HistoryAttachment[]
): CustomerHistoryEntry {
  const tooth = normalizeHistoryTooth(row.toothFdi, row.toothSurfaces)

  return {
    id: row.id,
    customerId: row.customerId,
    description: row.description,
    occurredOn: row.occurredOn,
    toothFdi: tooth.toothFdi,
    toothSurfaces: tooth.toothSurfaces,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    author: mapHistoryAuthor({
      id: row.authorId,
      name: row.authorName,
      image: row.authorImage,
    }),
    attachments,
  }
}

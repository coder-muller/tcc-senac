import { and, eq, gt, isNull, lt, ne } from "drizzle-orm"

import { db } from "@/lib/db"
import { events } from "@/lib/db/schema"
import { isEventOverlapAllowed } from "@/server/organizations/is-event-overlap-allowed"

export const EVENT_OVERLAP_ERROR = "Este horário conflita com outro evento."

type EventDatabase = Pick<typeof db, "select">

type AssertEventOverlapInput = {
  organizationId: string
  start: Date
  end: Date
  allDay: boolean
  excludeEventId?: string
}

export async function assertEventDoesNotOverlap(
  database: EventDatabase,
  input: AssertEventOverlapInput
): Promise<{ error: string } | undefined> {
  const overlapAllowed = await isEventOverlapAllowed(input.organizationId)

  if (overlapAllowed) {
    return
  }

  const filters = [
    eq(events.organizationId, input.organizationId),
    isNull(events.canceledAt),
    eq(events.allDay, input.allDay),
    lt(events.start, input.end),
    gt(events.end, input.start),
  ]

  if (input.excludeEventId) {
    filters.push(ne(events.id, input.excludeEventId))
  }

  const [conflict] = await database
    .select({ id: events.id })
    .from(events)
    .where(and(...filters))
    .limit(1)

  if (conflict) {
    return { error: EVENT_OVERLAP_ERROR }
  }
}

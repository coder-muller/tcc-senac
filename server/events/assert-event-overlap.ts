import { and, eq, gt, isNull, lt, ne, or } from "drizzle-orm"

import type { db } from "@/lib/db"
import { events, organizationSettings } from "@/lib/db/schema"

export const EVENT_OVERLAP_ERROR = "Este horário conflita com outro evento."

type EventDatabase = Pick<typeof db, "select">

type AssertEventOverlapInput = {
  organizationId: string
  start: Date
  end: Date
  allDay: boolean
  excludeEventId?: string
}

/**
 * Read through the caller's handle: inside a transaction the global `db` would
 * ask the pool for a second connection while the first one is held.
 */
async function readOverlapAllowed(
  database: EventDatabase,
  organizationId: string
) {
  const [settings] = await database
    .select({ eventOverlapAllowed: organizationSettings.eventOverlapAllowed })
    .from(organizationSettings)
    .where(eq(organizationSettings.organizationId, organizationId))
    .limit(1)

  return settings?.eventOverlapAllowed ?? false
}

export async function assertEventDoesNotOverlap(
  database: EventDatabase,
  input: AssertEventOverlapInput
): Promise<{ error: string } | undefined> {
  if (await readOverlapAllowed(database, input.organizationId)) {
    return
  }

  // Bare `start < end AND end > start` on the columns, so the planner can use
  // the (organization_id, start_at) and (organization_id, end_at) indexes.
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

/**
 * Same rule for several new timed slots at once (a package): one settings read
 * and one query for all of them. Returns the index of the first slot, in the
 * order given, that hits an existing event. Slots are not compared with each
 * other; the package schema already forbids that.
 */
export async function assertSlotsDoNotOverlap(
  database: EventDatabase,
  input: {
    organizationId: string
    slots: { start: Date; end: Date }[]
  }
): Promise<{ error: string; index: number } | undefined> {
  if (input.slots.length === 0) return

  if (await readOverlapAllowed(database, input.organizationId)) {
    return
  }

  const conflicts = await database
    .select({ start: events.start, end: events.end })
    .from(events)
    .where(
      and(
        eq(events.organizationId, input.organizationId),
        isNull(events.canceledAt),
        eq(events.allDay, false),
        or(
          ...input.slots.map((slot) =>
            and(lt(events.start, slot.end), gt(events.end, slot.start))
          )
        )
      )
    )

  if (conflicts.length === 0) return

  const index = input.slots.findIndex((slot) =>
    conflicts.some(
      (conflict) => conflict.start < slot.end && conflict.end > slot.start
    )
  )

  if (index === -1) return

  return { error: EVENT_OVERLAP_ERROR, index }
}

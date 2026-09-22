"use server"

import { addDays, addMinutes, differenceInMinutes, format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { and, asc, eq } from "drizzle-orm"

import {
  MAX_EVENT_DURATION_MINUTES,
  MIN_EVENT_DURATION_MINUTES,
} from "@/lib/calendar"
import { db } from "@/lib/db"
import { events } from "@/lib/db/schema"
import { normalizeMinutesShift } from "@/lib/calendar/series-scope"
import { toWallClock, toWallClockDateValue } from "@/lib/timezone"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { assertEventDoesNotOverlap } from "./assert-event-overlap"
import { requireEventAccess } from "./event-access"
import { resolveEventCustomer } from "./resolve-event-customer"
import {
  updateEventSeriesSchema,
  type UpdateEventSeriesInput,
} from "./series-schema"
import { followSessionDueDate, renumberSeries } from "./series-sessions"

/** Rolls the transaction back with a message the user can act on. */
class SeriesUpdateError extends Error {}

type SessionRow = typeof events.$inferSelect

/**
 * What the edited session passes on to the others. Only the fields that
 * changed travel, so a note written on one session survives a recolor of
 * the package.
 */
type PropagatedChanges = {
  tone?: SessionRow["tone"]
  description?: string | null
  allDay?: boolean
  time?:
    | { kind: "shift"; startMinutes: number; durationMinutes: number }
    | { kind: "absolute"; minutesOfDay: number; durationMinutes: number }
}

const wallMinutesOfDay = (instant: Date) => {
  const wall = toWallClock(instant)
  return wall.getHours() * 60 + wall.getMinutes()
}

/** Midnight in São Paulo of the day the instant falls on. */
const wallMidnight = (instant: Date) => {
  const wall = toWallClock(instant)
  const sinceMidnight =
    (wall.getHours() * 60 + wall.getMinutes()) * 60_000 +
    wall.getSeconds() * 1_000 +
    wall.getMilliseconds()

  return new Date(instant.getTime() - sinceMidnight)
}

const formatDay = (instant: Date) =>
  format(toWallClock(instant), "d 'de' MMM", { locale: ptBR })

function diffChanges(
  previous: SessionRow,
  next: {
    tone: SessionRow["tone"]
    description: string | null
    allDay: boolean
    start: Date
    end: Date
  }
): PropagatedChanges {
  const changes: PropagatedChanges = {}

  if (previous.tone !== next.tone) changes.tone = next.tone
  if (previous.description !== next.description) {
    changes.description = next.description
  }
  if (previous.allDay !== next.allDay) changes.allDay = next.allDay

  if (next.allDay) return changes

  const durationMinutes = differenceInMinutes(next.end, next.start)

  // A session that was all-day has no clock to measure a shift from, so the
  // new time is what the others receive.
  if (previous.allDay) {
    changes.time = {
      kind: "absolute",
      minutesOfDay: wallMinutesOfDay(next.start),
      durationMinutes,
    }
    return changes
  }

  // Measured on the clock, so a session pushed from 23:00 to 00:15 of the
  // next day reads as +75 min, not as a day back.
  const startMinutes = normalizeMinutesShift(
    wallMinutesOfDay(next.start) - wallMinutesOfDay(previous.start)
  )
  const durationShift =
    durationMinutes - differenceInMinutes(previous.end, previous.start)

  if (startMinutes !== 0 || durationShift !== 0) {
    changes.time = {
      kind: "shift",
      startMinutes,
      durationMinutes: durationShift,
    }
  }

  return changes
}

/** The sibling's next values, or `null` when nothing about it changes. */
function applyChanges(
  session: SessionRow,
  changes: PropagatedChanges
): Pick<
  SessionRow,
  "tone" | "description" | "allDay" | "start" | "end"
> | null {
  const next = {
    tone: changes.tone ?? session.tone,
    description:
      changes.description === undefined
        ? session.description
        : changes.description,
    allDay: changes.allDay ?? session.allDay,
    start: session.start,
    end: session.end,
  }

  if (next.allDay) {
    // A day is all the session keeps; a package never spans days per session.
    if (!session.allDay) {
      next.start = wallMidnight(session.start)
      next.end = addDays(next.start, 1)
    }
  } else if (changes.time?.kind === "absolute" && session.allDay) {
    // Neither side had a clock of its own, so the edited time is taken as
    // is; a sibling that already had one keeps it.
    next.start = addMinutes(
      wallMidnight(session.start),
      changes.time.minutesOfDay
    )
    next.end = addMinutes(next.start, changes.time.durationMinutes)
  } else if (changes.time?.kind === "shift" && !session.allDay) {
    next.start = addMinutes(session.start, changes.time.startMinutes)
    next.end = addMinutes(
      next.start,
      differenceInMinutes(session.end, session.start) +
        changes.time.durationMinutes
    )
  }

  const unchanged =
    next.tone === session.tone &&
    next.description === session.description &&
    next.allDay === session.allDay &&
    next.start.getTime() === session.start.getTime() &&
    next.end.getTime() === session.end.getTime()

  if (unchanged) return null

  // The date never propagates, so a shift cannot slide a session past
  // midnight either.
  if (
    toWallClockDateValue(next.start) !== toWallClockDateValue(session.start)
  ) {
    throw new SeriesUpdateError(
      `O novo horário levaria a sessão de ${formatDay(session.start)} para outro dia`
    )
  }

  if (!next.allDay) {
    const duration = differenceInMinutes(next.end, next.start)

    if (duration < MIN_EVENT_DURATION_MINUTES) {
      throw new SeriesUpdateError(
        `A sessão de ${formatDay(session.start)} ficaria com menos de 15 minutos`
      )
    }

    if (duration > MAX_EVENT_DURATION_MINUTES) {
      throw new SeriesUpdateError(
        `A sessão de ${formatDay(session.start)} ficaria com mais de 12 horas`
      )
    }
  }

  return next
}

/**
 * Saves one session of a package and carries what changed to the others in
 * scope: color, description and all-day as they are, time and duration as
 * the same shift on each session's own day. All or nothing: one session
 * that cannot follow keeps the whole package as it was.
 */
export async function updateEventSeries(
  input: UpdateEventSeriesInput
): Promise<{ data: { count: number } } | { error: string }> {
  const result = updateEventSeriesSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireEventAccess(
    "update",
    "Você não tem permissão para editar eventos"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const customer = await resolveEventCustomer(
    context.data.organizationId,
    result.data.customerId
  )

  if ("error" in customer) {
    return { error: customer.error }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const { organizationId } = context.data
  const { scope } = result.data
  const title = customer.data?.name ?? result.data.title
  const now = new Date()

  let outcome: {
    seriesId: string
    title: string
    previous: SessionRow
    next: SessionRow
    touchedIds: string[]
    changes: PropagatedChanges
  }

  try {
    outcome = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(events)
        .where(
          and(
            eq(events.id, result.data.id),
            eq(events.organizationId, organizationId)
          )
        )
        .for("update")
        .limit(1)

      if (!existing) {
        throw new SeriesUpdateError("Evento não encontrado")
      }

      if (!existing.seriesId) {
        throw new SeriesUpdateError("Este evento não faz parte de um pacote")
      }

      // A session was sold as part of the customer's package; the charge
      // stays with them, so the session cannot move to somebody else.
      if ((customer.data?.id ?? null) !== existing.customerId) {
        throw new SeriesUpdateError(
          "Uma sessão de pacote não pode mudar de cliente"
        )
      }

      const sessions = await tx
        .select()
        .from(events)
        .where(
          and(
            eq(events.organizationId, organizationId),
            eq(events.seriesId, existing.seriesId)
          )
        )
        .orderBy(asc(events.start), asc(events.id))
        .for("update")

      const changes = diffChanges(existing, {
        tone: result.data.tone,
        description: result.data.description,
        allDay: result.data.allDay,
        start: result.data.start,
        end: result.data.end,
      })

      const touched: { id: string; start: Date; end: Date; allDay: boolean }[] =
        []

      // The edited session takes the form as a whole, date included.
      const editedMoved =
        result.data.start.getTime() !== existing.start.getTime() ||
        result.data.end.getTime() !== existing.end.getTime() ||
        result.data.allDay !== existing.allDay

      const [updated] = await tx
        .update(events)
        .set({
          title,
          description: result.data.description,
          start: result.data.start,
          end: result.data.end,
          allDay: result.data.allDay,
          tone: result.data.tone,
          // The answer was about the old time; a moved session has to ask
          // again.
          ...(editedMoved ? { confirmedAt: null, confirmedBy: null } : {}),
          updatedAt: now,
        })
        .where(eq(events.id, existing.id))
        .returning()

      if (!updated) {
        throw new SeriesUpdateError("Evento não encontrado")
      }

      await followSessionDueDate(tx, {
        organizationId,
        eventId: existing.id,
        previousStart: existing.start,
        nextStart: result.data.start,
      })

      touched.push({
        id: existing.id,
        start: result.data.start,
        end: result.data.end,
        allDay: result.data.allDay,
      })

      // A canceled session has nothing to move; "following" is measured
      // from where the edited session was, not where it went.
      const siblings = sessions.filter(
        (session) =>
          session.id !== existing.id &&
          session.canceledAt === null &&
          (scope === "all" || session.start >= existing.start)
      )

      for (const session of siblings) {
        const next = applyChanges(session, changes)

        if (!next) continue

        const sessionMoved =
          next.start.getTime() !== session.start.getTime() ||
          next.end.getTime() !== session.end.getTime() ||
          next.allDay !== session.allDay

        await tx
          .update(events)
          .set({
            ...next,
            ...(sessionMoved ? { confirmedAt: null, confirmedBy: null } : {}),
            updatedAt: now,
          })
          .where(eq(events.id, session.id))

        touched.push({ id: session.id, ...next })
      }

      // Checked after every write so a session is measured against where
      // its neighbours are going, not where they were.
      for (const session of touched) {
        const overlap = await assertEventDoesNotOverlap(tx, {
          organizationId,
          start: session.start,
          end: session.end,
          allDay: session.allDay,
          excludeEventId: session.id,
        })

        if (overlap) {
          throw new SeriesUpdateError(
            `${overlap.error.replace(/\.$/, "")}: ${format(
              toWallClock(session.start),
              session.allDay ? "d 'de' MMM" : "d 'de' MMM 'às' HH:mm",
              { locale: ptBR }
            )}.`
          )
        }
      }

      await renumberSeries(tx, { organizationId, seriesId: existing.seriesId })

      return {
        seriesId: existing.seriesId,
        title,
        previous: existing,
        next: updated,
        touchedIds: touched.map((session) => session.id),
        changes,
      }
    })
  } catch (error) {
    if (error instanceof SeriesUpdateError) {
      return { error: error.message }
    }

    return { error: "Não foi possível atualizar o pacote" }
  }

  await tryRecordAuditLog({
    organizationId,
    actor,
    action: "event.series.update",
    entityType: "event",
    entityId: result.data.id,
    entityLabel: outcome.title,
    // The edited row before and after, like `event.update`; the rest of the
    // package is listed by id with what travelled to it.
    previous: outcome.previous,
    next: {
      ...outcome.next,
      scope,
      sessions: outcome.touchedIds,
      changes: outcome.changes,
    },
  })

  // A session stays owed after it changes, so the payment views follow.
  publishRealtime({
    organizationId,
    topics: ["events", "transactions"],
  })

  return { data: { count: outcome.touchedIds.length } }
}

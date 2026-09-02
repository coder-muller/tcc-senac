/**
 * Notes the shop writes on a customer's record after a job. Only regulars get
 * them: nobody keeps a file on somebody who came in once.
 */

import { HISTORY_NOTES } from "./catalog"
import type { SeedEvent } from "./events"
import { chance, pick, randomInt, sample } from "./random"
import { dayToDateValue } from "./schedule"

export type SeedHistory = {
  id: string
  customerId: string
  description: string
  occurredOn: string
  createdAt: Date
}

/** Share of a regular's visits that left a note behind. */
const NOTE_RATE = 0.45

export function buildHistory(
  events: readonly SeedEvent[],
  regularIds: ReadonlySet<string>
): SeedHistory[] {
  const byCustomer = new Map<string, SeedEvent[]>()

  for (const event of events) {
    if (!event.past || event.canceledAt) continue
    if (!regularIds.has(event.customer.id)) continue

    const visits = byCustomer.get(event.customer.id) ?? []
    visits.push(event)
    byCustomer.set(event.customer.id, visits)
  }

  const history: SeedHistory[] = []

  for (const [customerId, visits] of byCustomer) {
    const count = Math.max(
      1,
      Math.min(randomInt(1, 4), Math.round(visits.length * NOTE_RATE))
    )

    for (const visit of sample(visits, count)) {
      const occurredOn = dayToDateValue(visit.day)

      history.push({
        id: crypto.randomUUID(),
        customerId,
        description: chance(0.25)
          ? `${pick(HISTORY_NOTES)}. ${pick(HISTORY_NOTES)}`
          : pick(HISTORY_NOTES),
        occurredOn,
        createdAt: new Date(`${occurredOn}T18:00:00.000Z`),
      })
    }
  }

  return history
}

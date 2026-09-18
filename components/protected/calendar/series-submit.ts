import {
  buildSeriesSessions,
  isSeriesRangeTooLong,
  MAX_SERIES_SESSIONS,
  SERIES_RANGE_ERROR,
  type SeriesFormValues,
} from "@/lib/calendar"
import { unmaskBRL } from "@/lib/masks"
import type { CreateEventSeriesInput } from "@/server/events/series-schema"

type SeriesInputResult =
  | { data: CreateEventSeriesInput }
  | { error: string; path: keyof SeriesFormValues }

/** Turns the form into the action input, expanding the sessions on the client
 * so their dates carry the viewer's timezone. */
export function buildSeriesInput(data: SeriesFormValues): SeriesInputResult {
  if (!data.customer) {
    return { error: "Escolha o cliente", path: "customer" }
  }

  const amount = unmaskBRL(data.amount)

  if (!amount || amount === "0.00") {
    return { error: "O valor deve ser maior que zero", path: "amount" }
  }

  const sessions = buildSeriesSessions({
    fromDate: data.fromDate,
    toDate: data.toDate,
    days: data.days,
    duration: data.duration,
  })

  if (sessions.length === 0) {
    return {
      error: isSeriesRangeTooLong(data.fromDate, data.toDate)
        ? SERIES_RANGE_ERROR
        : "Nenhuma sessão no período",
      path: "toDate",
    }
  }

  if (sessions.length > MAX_SERIES_SESSIONS) {
    return {
      error: `O pacote pode ter no máximo ${MAX_SERIES_SESSIONS} sessões`,
      path: "toDate",
    }
  }

  return {
    data: {
      customerId: data.customer.id,
      sessions: sessions.map((session) => ({
        start: session.start,
        end: session.end,
        dueDate: data.dueMode === "single" ? data.dueDate : session.dueDate,
      })),
      amount,
      payment: data.paid
        ? { occurredOn: data.occurredOn, paymentMethod: data.paymentMethod }
        : null,
    },
  }
}

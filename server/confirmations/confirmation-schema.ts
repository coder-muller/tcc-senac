import { differenceInCalendarDays } from "date-fns"
import { z } from "zod"

import type { EventConfirmationSource } from "@/lib/calendar"

export const confirmationTokenSchema = z
  .string()
  .trim()
  .min(1, "Link inválido ou expirado")
  .max(128, "Link inválido ou expirado")

export const confirmEventByTokenSchema = z.object({
  token: confirmationTokenSchema,
})

export type ConfirmEventByTokenInput = z.input<typeof confirmEventByTokenSchema>

export type PublicConfirmationEvent = {
  eventId: string
  customerFirstName: string | null
  start: Date
  end: Date
  allDay: boolean
  confirmedAt: Date | null
  confirmedBy: EventConfirmationSource | null
  canceledAt: Date | null
}

export type ConfirmEventByTokenData = {
  start: Date
  end: Date
  allDay: boolean
  confirmedAt: Date
}

const dateSchema = z.coerce
  .date("Data inválida")
  .refine((value) => !Number.isNaN(value.getTime()), "Data inválida")

/** The list is for one day; a month is already generous. */
export const MAX_CONFIRMATION_RANGE_DAYS = 31

export const getDayConfirmationsSchema = z
  .object({
    from: dateSchema,
    to: dateSchema,
  })
  .superRefine((data, ctx) => {
    if (data.from >= data.to) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "O intervalo é inválido",
      })
      return
    }

    if (
      differenceInCalendarDays(data.to, data.from) > MAX_CONFIRMATION_RANGE_DAYS
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "O intervalo é grande demais",
      })
    }
  })

export type GetDayConfirmationsInput = z.input<typeof getDayConfirmationsSchema>

export type DayConfirmation = {
  eventId: string
  customerName: string
  customerPhone: string | null
  start: Date
  end: Date
  allDay: boolean
  confirmedAt: Date | null
  confirmationToken: string
}

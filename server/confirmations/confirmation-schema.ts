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

export const getDayConfirmationsSchema = z.object({
  from: dateSchema,
  to: dateSchema,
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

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

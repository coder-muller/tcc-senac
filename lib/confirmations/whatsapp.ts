import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { toWallClock } from "@/lib/timezone"

/**
 * wa.me wants the country code glued to the number. Phones are stored the way
 * they were typed, so Brazil is assumed and anything that is not a plausible
 * Brazilian number is refused rather than handed to WhatsApp to reject.
 */
export function toWhatsAppNumber(phone: string | null | undefined) {
  const digits = phone?.replace(/\D/g, "") ?? ""

  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`
  }

  if (
    digits.startsWith("55") &&
    (digits.length === 12 || digits.length === 13)
  ) {
    return digits
  }

  return null
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name
}

/** "14h" and "14h30" are how the hour is said out loud; "14:00" is not. */
function formatSpokenTime(date: Date) {
  const minutes = format(date, "mm")

  return minutes === "00"
    ? `${format(date, "H")}h`
    : `${format(date, "H")}h${minutes}`
}

/**
 * Five ways to ask the same thing, so a client who books every week is not
 * read the same sentence every week.
 *
 * Each one is written the way a person types on WhatsApp: the greeting, the
 * horário and the ask on their own lines, with the link last so the app can
 * turn it into a card. One paragraph carrying all three reads like a form
 * letter no matter how warm the words are.
 */
const templates: ((parts: MessageParts) => string)[] = [
  ({ name, day, time, link }) =>
    `Oi, ${name}!\n\nPassando para confirmar seu horário de ${day}, às ${time}.\n\nÉ só tocar aqui:\n${link}`,
  ({ name, day, time, link }) =>
    `Olá, ${name}, tudo bem?\n\nSeu horário está marcado para ${day}, às ${time}.\n\nConsegue confirmar por aqui?\n${link}`,
  ({ name, day, time, link }) =>
    `Olá, ${name}!\n\nPassando para lembrar do seu horário: ${day}, às ${time}.\n\nPara confirmar, é só tocar no link:\n${link}`,
  ({ name, day, time, link }) =>
    `Oi, ${name}!\n\nSeu horário de ${day}, às ${time}, está reservado.\n\nVocê confirma por aqui?\n${link}`,
  ({ name, day, time, link }) =>
    `Olá, ${name}!\n\nTe espero na ${day}, às ${time}.\n\nToque aqui para confirmar:\n${link}`,
]

const allDayTemplates: ((parts: MessageParts) => string)[] = [
  ({ name, day, link }) =>
    `Oi, ${name}!\n\nPassando para confirmar seu horário de ${day}.\n\nÉ só tocar aqui:\n${link}`,
  ({ name, day, link }) =>
    `Olá, ${name}, tudo bem?\n\nSeu horário está marcado para ${day}.\n\nConsegue confirmar por aqui?\n${link}`,
  ({ name, day, link }) =>
    `Olá, ${name}!\n\nPassando para lembrar do seu horário de ${day}.\n\nPara confirmar, é só tocar no link:\n${link}`,
  ({ name, day, link }) =>
    `Oi, ${name}!\n\nSeu horário de ${day} está reservado.\n\nVocê confirma por aqui?\n${link}`,
  ({ name, day, link }) =>
    `Olá, ${name}!\n\nTe espero na ${day}.\n\nToque aqui para confirmar:\n${link}`,
]

type MessageParts = {
  name: string
  day: string
  time: string
  link: string
}

/** Stable per event, so reopening the dashboard never rewrites the message. */
function templateIndex(seed: string, length: number) {
  let hash = 0

  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 100000
  }

  return hash % length
}

type ConfirmationMessageInput = {
  eventId: string
  customerName: string
  start: Date
  allDay: boolean
  link: string
}

export function buildConfirmationMessage({
  eventId,
  customerName,
  start,
  allDay,
  link,
}: ConfirmationMessageInput) {
  // Read in São Paulo, not in the sender's browser: the client is there.
  const local = toWallClock(start)
  const parts: MessageParts = {
    name: firstName(customerName),
    day: format(local, "EEEE (dd/MM)", { locale: ptBR }),
    time: formatSpokenTime(local),
    link,
  }
  const pool = allDay ? allDayTemplates : templates

  return pool[templateIndex(eventId, pool.length)]!(parts)
}

export function buildConfirmationLink(origin: string, token: string) {
  return `${origin}/confirmar/${token}`
}

export function buildWhatsAppHref(number: string, message: string) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

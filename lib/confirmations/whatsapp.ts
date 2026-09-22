import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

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

/**
 * Five ways to ask the same thing, so a client who books every week is not
 * read the same sentence every week.
 */
const templates: ((parts: MessageParts) => string)[] = [
  ({ name, day, time, link }) =>
    `Oi, ${name}! Passando pra confirmar seu horário de ${day} às ${time}. É só tocar aqui: ${link}`,
  ({ name, day, time, link }) =>
    `Oi, ${name}! Tudo bem? Seu horário é ${day} às ${time}. Confirma pra mim? ${link}`,
  ({ name, day, time, link }) =>
    `Olá, ${name}! Lembrete do seu horário: ${day}, às ${time}. Confirme por aqui: ${link}`,
  ({ name, day, time, link }) =>
    `Oi, ${name}! Seu horário de ${day} às ${time} está reservado. Confirma pra mim neste link? ${link}`,
  ({ name, day, time, link }) =>
    `Olá, ${name}! Só confirmando que te espero ${day} às ${time}. Dá um toque aqui pra confirmar: ${link}`,
]

const allDayTemplates: ((parts: MessageParts) => string)[] = [
  ({ name, day, link }) =>
    `Oi, ${name}! Passando pra confirmar seu horário de ${day}. É só tocar aqui: ${link}`,
  ({ name, day, link }) =>
    `Oi, ${name}! Tudo bem? Seu horário é ${day}. Confirma pra mim? ${link}`,
  ({ name, day, link }) =>
    `Olá, ${name}! Lembrete do seu horário de ${day}. Confirme por aqui: ${link}`,
  ({ name, day, link }) =>
    `Oi, ${name}! Seu horário de ${day} está reservado. Confirma pra mim neste link? ${link}`,
  ({ name, day, link }) =>
    `Olá, ${name}! Só confirmando que te espero ${day}. Dá um toque aqui pra confirmar: ${link}`,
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
  const parts: MessageParts = {
    name: firstName(customerName),
    day: format(start, "EEEE (dd/MM)", { locale: ptBR }),
    time: format(start, "HH:mm"),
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

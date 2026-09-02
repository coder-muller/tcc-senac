/**
 * Brazilian name, phone, document and email fixtures. Phones and documents are
 * generated as bare digits, which is how `customerFormSchema` normalizes them
 * before they reach the database.
 */

import { chance, pick, randomInt } from "./random"

const FIRST_NAMES: readonly string[] = [
  "Adriana",
  "Alexandre",
  "Aline",
  "André",
  "Beatriz",
  "Bruno",
  "Camila",
  "Carlos",
  "Caroline",
  "Cristiano",
  "Daniel",
  "Débora",
  "Diego",
  "Eduardo",
  "Elisa",
  "Fábio",
  "Felipe",
  "Fernanda",
  "Gabriel",
  "Giovana",
  "Guilherme",
  "Gustavo",
  "Helena",
  "Henrique",
  "Isabela",
  "Jéssica",
  "João",
  "Juliana",
  "Leandro",
  "Letícia",
  "Lucas",
  "Luciana",
  "Marcelo",
  "Mariana",
  "Mateus",
  "Natália",
  "Otávio",
  "Patrícia",
  "Paulo",
  "Rafael",
  "Renata",
  "Ricardo",
  "Roberta",
  "Rodrigo",
  "Samuel",
  "Simone",
  "Thiago",
  "Vanessa",
  "Vinícius",
  "Willian",
]

const LAST_NAMES: readonly string[] = [
  "Almeida",
  "Andrade",
  "Barbosa",
  "Bertolini",
  "Bianchi",
  "Cardoso",
  "Carvalho",
  "Cavalcanti",
  "Correia",
  "Costa",
  "Dias",
  "Duarte",
  "Ferreira",
  "Fontana",
  "Gomes",
  "Gonçalves",
  "Kremer",
  "Lima",
  "Lopes",
  "Machado",
  "Marques",
  "Martins",
  "Melo",
  "Mendes",
  "Moraes",
  "Nascimento",
  "Nogueira",
  "Nunes",
  "Oliveira",
  "Pereira",
  "Pinheiro",
  "Ramos",
  "Ribeiro",
  "Rocha",
  "Rodrigues",
  "Sartori",
  "Schmitt",
  "Silveira",
  "Souza",
  "Tavares",
  "Teixeira",
  "Vargas",
  "Vieira",
  "Zanella",
]

/** DDDs the shop actually draws from, not the whole country. */
const LOCAL_DDDS: readonly string[] = ["51", "51", "51", "54", "53", "11"]

const EMAIL_DOMAINS: readonly string[] = [
  "gmail.com",
  "gmail.com",
  "gmail.com",
  "hotmail.com",
  "hotmail.com",
  "outlook.com",
  "yahoo.com.br",
  "icloud.com",
]

export function randomFullName(): string {
  const middle = chance(0.35) ? ` ${pick(LAST_NAMES)}` : ""

  return `${pick(FIRST_NAMES)}${middle} ${pick(LAST_NAMES)}`
}

/**
 * Mobile number: DDD, the mandatory 9, then eight digits. The first of those
 * stays in 6-9 — Brazilian mobiles came from the old 8xxx and 9xxx ranges, so
 * anything lower reads as invented at a glance.
 */
export function randomPhone(): string {
  const suffix = Array.from({ length: 7 }, () => randomInt(0, 9)).join("")

  return `${pick(LOCAL_DDDS)}9${randomInt(6, 9)}${suffix}`
}

function cpfCheckDigit(digits: readonly number[]): number {
  const weight = digits.length + 1
  const sum = digits.reduce(
    (total, digit, index) => total + digit * (weight - index),
    0
  )
  const check = 11 - (sum % 11)

  return check >= 10 ? 0 : check
}

/** A syntactically valid CPF, so the app's own validators accept it. */
export function randomDocument(): string {
  const base = Array.from({ length: 9 }, () => randomInt(0, 9))
  const first = cpfCheckDigit(base)
  const second = cpfCheckDigit([...base, first])

  return [...base, first, second].join("")
}

function slugifyName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z ]/g, "")
    .trim()
}

export function emailFor(name: string): string {
  const parts = slugifyName(name).split(" ").filter(Boolean)
  const first = parts[0] ?? "cliente"
  const last = parts[parts.length - 1] ?? "moment"

  const handle = pick([
    `${first}.${last}`,
    `${first}${last}`,
    `${first}.${last}${randomInt(1, 99)}`,
    `${first}${randomInt(70, 99)}`,
    `${first[0]}${last}`,
  ])

  return `${handle}@${pick(EMAIL_DOMAINS)}`
}

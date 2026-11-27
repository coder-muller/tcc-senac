import type { ReactElement } from "react"
import { Resend } from "resend"

import { env } from "@/lib/env"

let client: Resend | undefined

function getClient(apiKey: string) {
  client ??= new Resend(apiKey)
  return client
}

/** Whether a real provider is configured; false only allowed outside production. */
export function isEmailConfigured() {
  return Boolean(env.RESEND_API_KEY)
}

export async function sendEmail({
  to,
  subject,
  react,
  text,
}: {
  to: string
  subject: string
  react: ReactElement
  text: string
}): Promise<void> {
  const apiKey = env.RESEND_API_KEY
  if (!apiKey) {
    console.error("[email] RESEND_API_KEY is not set")
    throw new Error("Não foi possível enviar o email")
  }

  const { error } = await getClient(apiKey).emails.send({
    from: env.EMAIL_FROM,
    to,
    subject,
    react,
    text,
  })

  if (error) {
    console.error(`[email] Resend error ${error.name}: ${error.message}`)
    throw new Error("Não foi possível enviar o email")
  }
}

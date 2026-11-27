import { toast } from "sonner"

import { authErrorMessage } from "@/lib/auth/error-messages"

type SendResult = {
  error: {
    code?: string | null
    message?: string | null
    status?: number
  } | null
}

/**
 * Shared onResend for ResendCodeButton: toast the outcome, report success.
 * A 429 reports "rate-limited" so the button cools down instead of inviting
 * another tap.
 */
export async function runResend(
  send: () => Promise<SendResult>
): Promise<boolean | "rate-limited"> {
  try {
    const { error } = await send()

    if (error) {
      toast.error("Não foi possível reenviar o código", {
        id: "resend-code",
        description: authErrorMessage(error, "Tente novamente em instantes."),
      })
      return error.status === 429 ? "rate-limited" : false
    }

    toast.success("Código reenviado", { id: "resend-code" })
    return true
  } catch {
    toast.error("Não foi possível reenviar o código", {
      id: "resend-code",
      description: "Verifique sua conexão e tente novamente.",
    })
    return false
  }
}

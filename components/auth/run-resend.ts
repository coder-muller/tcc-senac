import { toast } from "sonner"

import { authErrorMessage } from "@/lib/auth/error-messages"

type SendResult = {
  error: {
    code?: string | null
    message?: string | null
    status?: number
  } | null
}

/** Shared onResend for ResendCodeButton: toast the outcome, report success. */
export async function runResend(
  send: () => Promise<SendResult>
): Promise<boolean> {
  try {
    const { error } = await send()

    if (error) {
      toast.error("Não foi possível reenviar o código", {
        id: "resend-code",
        description: authErrorMessage(error, "Tente novamente em instantes."),
      })
      return false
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

import { HugeiconsIcon } from "@hugeicons/react"
import { WhatsappIcon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"

export type VerificationReason = "trial-ended" | "trial-used"

type VerificationNoticeProps = {
  reason: VerificationReason
  email: string
  supportWhatsapp: string | null
}

const copy: Record<VerificationReason, string> = {
  "trial-ended":
    "Seu período de experiência terminou. Fale com a gente para verificar sua conta e continuar de onde parou — seus dados estão guardados.",
  "trial-used":
    "Para criar uma nova empresa, sua conta precisa ser verificada. Fale com a gente que resolvemos rapidinho.",
}

export function VerificationNotice({
  reason,
  email,
  supportWhatsapp,
}: VerificationNoticeProps) {
  const message = `Olá! Quero verificar minha conta no Moment (${email}).`

  return (
    <div className="space-y-4">
      <p className="text-pretty text-muted-foreground">{copy[reason]}</p>
      {supportWhatsapp ? (
        <Button
          className="w-full"
          nativeButton={false}
          render={
            <a
              href={`https://wa.me/${supportWhatsapp}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noopener noreferrer"
            />
          }
        >
          <HugeiconsIcon icon={WhatsappIcon} strokeWidth={2} aria-hidden />
          Falar com o suporte
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">
          Entre em contato com o suporte para verificar sua conta.
        </p>
      )}
    </div>
  )
}

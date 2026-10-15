import { HugeiconsIcon } from "@hugeicons/react"
import { CheckmarkBadge01Icon, WhatsappIcon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import { TRIAL_DAYS } from "@/lib/verification/trial"

export type VerificationReason = "trial-ended" | "trial-used"

type VerificationNoticeProps = {
  reason: VerificationReason
  email: string
  supportWhatsapp: string | null
}

const copy: Record<VerificationReason, string> = {
  "trial-ended": `Seus ${TRIAL_DAYS} dias de experiência terminaram. Fale com a gente para verificar sua conta e continuar de onde parou. Tudo o que você cadastrou continua guardado.`,
  "trial-used": `Você já usou seus ${TRIAL_DAYS} dias de experiência. Para criar uma nova empresa, fale com a gente e verificamos sua conta.`,
}

/** Lands after the card, so the strip reads as the card's opening line. */
const STRIP_DELAY_MS = 320
const DAY_STAGGER_MS = 45

/**
 * The trial as seven days already lived, then the one step left. Seven bars
 * on purpose: it is the count of bars in the mark.
 */
function TrialStrip() {
  const days = Array.from({ length: TRIAL_DAYS }, (_, index) => index)
  const stepDelay = STRIP_DELAY_MS + TRIAL_DAYS * DAY_STAGGER_MS + 120

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1">
        {days.map((day) => (
          <span
            key={day}
            className="h-1.5 flex-1 animate-bar-draw rounded-full bg-foreground motion-reduce:animate-quiet-fade"
            style={{
              animationDelay: `${STRIP_DELAY_MS + day * DAY_STAGGER_MS}ms`,
            }}
          />
        ))}
        <span
          className="ms-1 flex h-6 animate-rise items-center gap-1 rounded-full bg-brand-muted ps-1.5 pe-2.5 text-xs font-medium text-brand-muted-foreground motion-reduce:animate-quiet-fade"
          style={{ animationDelay: `${stepDelay}ms` }}
        >
          <HugeiconsIcon
            icon={CheckmarkBadge01Icon}
            strokeWidth={2}
            className="size-3.5"
            aria-hidden
          />
          Verificação
        </span>
      </div>
      <p className="text-xs text-muted-foreground tabular-nums">
        {TRIAL_DAYS} de {TRIAL_DAYS} dias de experiência
      </p>
    </div>
  )
}

export function VerificationNotice({
  reason,
  email,
  supportWhatsapp,
}: VerificationNoticeProps) {
  const message = `Olá! Quero verificar minha conta no Moment (${email}).`

  return (
    <div className="flex flex-col gap-6 rounded-2xl border bg-card p-6 shadow-xs">
      <TrialStrip />

      <p className="text-center text-pretty text-muted-foreground">
        {copy[reason]}
      </p>

      {supportWhatsapp ? (
        <div className="flex flex-col gap-2">
          <Button
            size="lg"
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
            <HugeiconsIcon
              icon={WhatsappIcon}
              strokeWidth={2}
              data-icon="inline-start"
              aria-hidden
            />
            Falar com o suporte
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Abre uma conversa no WhatsApp com a mensagem pronta.
          </p>
        </div>
      ) : (
        <p className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
          Escreva para o suporte do Moment informando o e-mail{" "}
          <span className="font-medium text-foreground">{email}</span>.
        </p>
      )}
    </div>
  )
}

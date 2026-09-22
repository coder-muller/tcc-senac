import type { Metadata } from "next"

import { getEventByConfirmationToken } from "@/server/confirmations/get-event-by-confirmation-token"
import {
  ConfirmationCard,
  ConfirmedState,
} from "@/components/confirmations/confirmation-card"
import {
  ConfirmationNotice,
  ConfirmationShell,
} from "@/components/confirmations/confirmation-shell"

export const metadata: Metadata = {
  title: "Confirmar horário",
  robots: { index: false, follow: false },
}

export default async function ConfirmEventPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const response = await getEventByConfirmationToken(token)

  if ("error" in response) {
    return (
      <ConfirmationShell>
        <ConfirmationNotice
          title="Link inválido ou expirado"
          description="Não encontramos este horário. Se o link veio de uma mensagem antiga, peça um novo para a empresa."
        />
      </ConfirmationShell>
    )
  }

  const event = response.data

  if (event.canceledAt) {
    return (
      <ConfirmationShell>
        <ConfirmationNotice
          title="Horário cancelado"
          description="Este horário foi cancelado. Entre em contato com a empresa para remarcar."
        />
      </ConfirmationShell>
    )
  }

  if (event.confirmedAt) {
    return (
      <ConfirmationShell>
        <ConfirmedState start={event.start} allDay={event.allDay} />
      </ConfirmationShell>
    )
  }

  if (event.end < new Date()) {
    return (
      <ConfirmationShell>
        <ConfirmationNotice
          title="Este horário já passou"
          description="Não dá mais para confirmar por aqui. Fale com a empresa se precisar de um novo horário."
        />
      </ConfirmationShell>
    )
  }

  return (
    <ConfirmationShell>
      <ConfirmationCard
        token={token}
        customerFirstName={event.customerFirstName}
        start={event.start}
        allDay={event.allDay}
      />
    </ConfirmationShell>
  )
}

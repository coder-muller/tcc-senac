"use client"

import type { DialogStep } from "@/components/protected/guide/steps-dialog"

import {
  CustomerMoneyFigure,
  EventDetailsFigure,
  FreshLookFigure,
  MirroredReportsFigure,
  SocialSignInFigure,
  TodayBarFigure,
} from "./release-figures"

export type Release = {
  /**
   * What each browser remembers having seen. A new value shows the dialog
   * again to everyone, once.
   */
  id: string
  /** How the account card names this release, as in "Outubro de 2026". */
  name: string
  steps: DialogStep[]
}

/**
 * The release being announced. To ship the next one, bump `id` to its month,
 * rename it and replace the steps; talk only about what people will notice.
 */
export const CURRENT_RELEASE: Release = {
  id: "2026-10",
  name: "Outubro de 2026",
  steps: [
    {
      key: "intro",
      title: "O Moment está de cara nova",
      body: (
        <>
          Letra nova, um tom azul nos detalhes e mudanças no painel, na agenda,
          na ficha do cliente e nos relatórios. São cinco passos rápidos; se
          preferir descobrir usando, pule.
        </>
      ),
      figure: () => <FreshLookFigure />,
    },
    {
      key: "dashboard",
      title: "Seu dia em uma barra",
      body: (
        <>
          O painel mostra hoje como uma barra das 8h às 18h: o que já passou, o
          que está acontecendo e o que vem a seguir. Logo abaixo ficam as
          confirmações do dia e uma prévia de amanhã.
        </>
      ),
      figure: () => <TodayBarFigure />,
    },
    {
      key: "calendar",
      title: "Eventos abrem em uma janela",
      body: (
        <>
          Clique num evento na agenda e os detalhes abrem por cima da semana, ou
          sobem do rodapé no celular. Confirmação, espera e pagamento viram
          botões logo abaixo, ao lado do que cada um muda.
        </>
      ),
      figure: () => <EventDetailsFigure />,
    },
    {
      key: "customers",
      title: "A ficha do cliente, mais clara",
      body: (
        <>
          Em Pagamentos, o topo soma o que está vencido, a vencer e recebido, e
          cada parcela em aberto tem o botão de pagar na própria linha. A agenda
          virou uma linha do tempo, com o próximo evento em destaque.
        </>
      ),
      figure: () => <CustomerMoneyFigure />,
    },
    {
      key: "reports",
      title: "Relatórios mais diretos",
      body: (
        <>
          O topo resume o período em receita, despesas e o que sobrou. No
          gráfico, receitas sobem e despesas descem da mesma linha, e as
          categorias dividem uma faixa só, do tamanho de cada uma.
        </>
      ),
      figure: () => <MirroredReportsFigure />,
    },
    {
      key: "account",
      title: "Entre com Google ou GitHub",
      body: (
        <>
          Sua conta agora tem página própria, no menu do seu usuário. Lá você
          vincula Google ou GitHub para entrar com um clique e encerra sessões
          abertas em outros aparelhos.
        </>
      ),
      figure: () => <SocialSignInFigure />,
    },
  ],
}

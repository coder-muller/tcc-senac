"use client"

import type { ReactNode } from "react"

import { useIsMac } from "@/hooks/use-is-mac"
import { Kbd } from "@/components/ui/kbd"

import {
  CustomersFigure,
  EventFigure,
  ExpenseFigure,
  PaymentFigure,
  ReadyFigure,
  ReportsFigure,
  SidebarFigure,
  WelcomeFigure,
} from "./guide-figures"

/**
 * The shortcut sits inside a sentence, so it cannot borrow ShortcutKbd: that
 * one hides itself below md, which would leave a hole in the line on a phone.
 */
function ModKey() {
  const isMac = useIsMac()

  return <Kbd>{isMac ? "⌘" : "Ctrl"}</Kbd>
}

export type GuideStep = {
  key: string
  title: string
  body: ReactNode
  figure: () => ReactNode
}

export const GUIDE_STEPS: GuideStep[] = [
  {
    key: "welcome",
    title: "Bem-vindo ao Moment",
    body: (
      <>
        Leva menos de um minuto. Vamos passar pelo essencial: onde ficam seus
        clientes, como marcar um evento e onde o dinheiro aparece depois. Se
        preferir explorar por conta própria, pule a qualquer momento.
      </>
    ),
    figure: () => <WelcomeFigure />,
  },
  {
    key: "sidebar",
    title: "O menu sai do caminho",
    body: (
      <>
        No computador, a barra lateral abre e fecha no botão do canto ou pelo
        atalho <ModKey /> <Kbd>B</Kbd>. No telefone, o menu e a busca ficam no
        botão flutuante do rodapé. A busca alcança clientes, eventos e
        lançamentos de qualquer página, e responde à tecla <Kbd>F</Kbd>.
      </>
    ),
    figure: () => <SidebarFigure />,
  },
  {
    key: "customers",
    title: "Comece pelos clientes",
    body: (
      <>
        Cadastre a pessoa uma vez, em Clientes, e o resto passa a se juntar
        sozinho na ficha dela: agenda, pagamentos, documentos e o histórico dos
        atendimentos.
      </>
    ),
    figure: () => <CustomersFigure />,
  },
  {
    key: "events",
    title: "Marque os eventos",
    body: (
      <>
        No Calendário, alterne entre dia, semana e mês e clique no horário para
        abrir um evento. Ligue o evento a um cliente e ele aparece também na
        agenda da ficha, sem trabalho a mais.
      </>
    ),
    figure: () => <EventFigure />,
  },
  {
    key: "payments",
    title: "Anexe o pagamento ao evento",
    body: (
      <>
        Clique com o botão direito sobre o evento, ou segure o toque no celular,
        e escolha Adicionar pagamento. O valor entra em Finanças já ligado ao
        evento e ao cliente, sem precisar lançar de novo.
      </>
    ),
    figure: () => <PaymentFigure />,
  },
  {
    key: "expenses",
    title: "Registre as despesas",
    body: (
      <>
        O que sai também mora em Finanças. Em Nova transação, escolha Despesa,
        dê uma categoria e informe o valor. Receitas e despesas dividem a mesma
        lista, e o filtro do topo separa as duas.
      </>
    ),
    figure: () => <ExpenseFigure />,
  },
  {
    key: "reports",
    title: "Confira os relatórios",
    body: (
      <>
        Relatórios fecha a conta do período: receita, despesas e resultado, com
        a quebra por categoria logo abaixo. O seletor de período comanda a tela
        inteira, e os filtros trocam a natureza e o agrupamento do gráfico.
      </>
    ),
    figure: () => <ReportsFigure />,
  },
  {
    key: "ready",
    title: "Você está pronto",
    body: (
      <>
        Viu como é simples? Clientes, agenda e dinheiro ficam no mesmo lugar, e
        o dia a dia da empresa passa a caber em uma tela só. O resto você
        descobre usando, e a busca encurta o caminho sempre que precisar.
      </>
    ),
    figure: () => <ReadyFigure />,
  },
]

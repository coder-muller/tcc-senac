"use client"

import type { ReactNode } from "react"

import type { Device } from "./guide-kit"
import {
  CalendarScene,
  FinancesScene,
  PaymentScene,
  ReportsScene,
} from "./guide-money-scenes"
import {
  CustomersScene,
  FeaturesScene,
  NavigationScene,
  ReadyScene,
  SheetsScene,
  ShortcutsScene,
  TodayScene,
  WelcomeScene,
} from "./guide-scenes"

export type GuideChapter = {
  key: string
  /** How the index and the progress name the chapter: one or two words. */
  label: string
  title: string
  body: ReactNode
  /** Keyboard shortcuts the chapter teaches; only a computer shows them. */
  shortcuts?: { keys: string[]; label: string }[]
  scene: () => ReactNode
}

/**
 * The same story told twice. A computer and a phone reach the same features
 * through different hands — the cursor and the keyboard on one, the dock, the
 * sheets and the thumb on the other — so each gets its own words and its own
 * scenes. Each also gets one chapter the other has no use for: shortcuts on
 * a computer, sheets on a phone.
 */
const DESKTOP: GuideChapter[] = [
  {
    key: "welcome",
    label: "Boas-vindas",
    title: "Bem-vindo ao Moment",
    body: (
      <>
        Clientes, agenda e dinheiro no mesmo lugar. Em dois minutos você conhece
        o essencial, um capítulo de cada vez. Use as setas do teclado ou clique
        no índice para ir direto a um tema.
      </>
    ),
    shortcuts: [
      { keys: ["←", "→"], label: "Navegar" },
      { keys: ["Esc"], label: "Fechar" },
    ],
    scene: () => <WelcomeScene device="desktop" />,
  },
  {
    key: "navigation",
    label: "Menu e busca",
    title: "Menu e busca sempre à mão",
    body: (
      <>
        A barra lateral leva a cada área do app e recolhe quando você quer
        espaço. A busca encontra clientes, eventos e lançamentos de qualquer
        página: abra e comece a digitar.
      </>
    ),
    shortcuts: [
      { keys: ["F"], label: "Buscar" },
      { keys: ["mod", "K"], label: "Buscar de um campo" },
      { keys: ["mod", "B"], label: "Recolher o menu" },
    ],
    scene: () => <NavigationScene device="desktop" />,
  },
  {
    key: "dashboard",
    label: "Dashboard",
    title: "O seu dia de relance",
    body: (
      <>
        O Dashboard mostra o dia numa barra das 8h às 18h: o que já passou, o
        que está acontecendo agora e o que vem depois. Logo abaixo ficam as
        confirmações de hoje e uma prévia de amanhã.
      </>
    ),
    scene: () => <TodayScene device="desktop" />,
  },
  {
    key: "customers",
    label: "Clientes",
    title: "Uma ficha com tudo do cliente",
    body: (
      <>
        Cadastre a pessoa uma vez, em Clientes. Agenda, pagamentos, histórico de
        atendimentos e documentos passam a se juntar na ficha dela, cada um na
        sua aba.
      </>
    ),
    shortcuts: [
      { keys: ["N"], label: "Novo cliente" },
      { keys: ["1–5"], label: "Abas da ficha" },
      { keys: ["E"], label: "Editar" },
    ],
    scene: () => <CustomersScene device="desktop" />,
  },
  {
    key: "calendar",
    label: "Calendário",
    title: "Marque na agenda",
    body: (
      <>
        No Calendário, alterne entre dia, semana e mês e clique num horário
        vazio para criar o evento. Ligue o evento a um cliente e ele aparece
        também na agenda da ficha, sem trabalho a mais.
      </>
    ),
    shortcuts: [
      { keys: ["N"], label: "Novo evento" },
      { keys: ["T"], label: "Hoje" },
      { keys: ["←", "→"], label: "Período" },
    ],
    scene: () => <CalendarScene device="desktop" />,
  },
  {
    key: "payments",
    label: "Pagamentos",
    title: "O pagamento entra pelo evento",
    body: (
      <>
        Clique com o botão direito sobre o evento e escolha Adicionar pagamento.
        O valor entra em Finanças já ligado ao evento e ao cliente, sem precisar
        lançar de novo.
      </>
    ),
    scene: () => <PaymentScene device="desktop" />,
  },
  {
    key: "finances",
    label: "Finanças",
    title: "Receitas e despesas lado a lado",
    body: (
      <>
        Finanças guarda tudo o que entra e sai. Em Nova transação, escolha
        Receita ou Despesa, dê uma categoria e informe o valor. O filtro do topo
        separa as duas listas.
      </>
    ),
    shortcuts: [{ keys: ["N"], label: "Nova transação" }],
    scene: () => <FinancesScene device="desktop" />,
  },
  {
    key: "reports",
    label: "Relatórios",
    title: "O mês fechado em uma tela",
    body: (
      <>
        Relatórios soma receita, despesas e resultado do período escolhido. No
        gráfico, receitas sobem e despesas descem da mesma linha, e as
        categorias dividem uma faixa só, cada uma do seu tamanho.
      </>
    ),
    scene: () => <ReportsScene device="desktop" />,
  },
  {
    key: "features",
    label: "Funcionalidades",
    title: "Ligue só o que você usa",
    body: (
      <>
        Em Configurações, na aba Empresa, ficam os recursos opcionais: fila de
        espera, pacotes de sessões, confirmação pelo WhatsApp e anamnese.
        Desligados, eles saem do caminho.
      </>
    ),
    scene: () => <FeaturesScene device="desktop" />,
  },
  {
    key: "shortcuts",
    label: "Atalhos",
    title: "Atalhos para ir mais rápido",
    body: (
      <>
        Quase toda tela responde ao teclado, e os botões mostram a própria tecla
        ao lado do nome. Os de uma letra só não disparam enquanto você digita
        num campo.
      </>
    ),
    scene: () => <ShortcutsScene />,
  },
  {
    key: "ready",
    label: "Pronto",
    title: "Tudo pronto para começar",
    body: (
      <>
        Comece cadastrando um cliente e marcando o primeiro evento; o resto se
        encaixa sozinho. Para rever este guia, clique no seu nome no pé da barra
        lateral e depois na engrenagem, que abre a sua Conta.
      </>
    ),
    scene: () => <ReadyScene device="desktop" />,
  },
]

const MOBILE: GuideChapter[] = [
  {
    key: "welcome",
    label: "Boas-vindas",
    title: "Bem-vindo ao Moment",
    body: (
      <>
        Clientes, agenda e dinheiro no mesmo lugar. Em dois minutos você conhece
        o essencial. Deslize para os lados ou toque nas bordas da imagem para
        avançar e voltar.
      </>
    ),
    scene: () => <WelcomeScene device="mobile" />,
  },
  {
    key: "navigation",
    label: "Menu e busca",
    title: "Tudo começa no rodapé",
    body: (
      <>
        No celular, o botão flutuante do rodapé é a porta de entrada. Buscar
        encontra clientes, eventos e lançamentos, e o menu ao lado leva a cada
        área do app.
      </>
    ),
    scene: () => <NavigationScene device="mobile" />,
  },
  {
    key: "dashboard",
    label: "Dashboard",
    title: "O seu dia de relance",
    body: (
      <>
        O Dashboard mostra o dia numa barra das 8h às 18h, com o que está
        acontecendo agora em destaque. Logo abaixo ficam as confirmações de hoje
        e uma prévia de amanhã.
      </>
    ),
    scene: () => <TodayScene device="mobile" />,
  },
  {
    key: "customers",
    label: "Clientes",
    title: "Uma ficha com tudo do cliente",
    body: (
      <>
        Cadastre a pessoa uma vez, em Clientes. Agenda, pagamentos, histórico e
        documentos se juntam na ficha dela; toque nas abas, ou arraste-as para o
        lado, para ver cada parte.
      </>
    ),
    scene: () => <CustomersScene device="mobile" />,
  },
  {
    key: "calendar",
    label: "Calendário",
    title: "Marque na agenda",
    body: (
      <>
        Toque num horário vazio do dia e o formulário sobe do rodapé. Ligue o
        evento a um cliente e ele aparece também na agenda da ficha.
      </>
    ),
    scene: () => <CalendarScene device="mobile" />,
  },
  {
    key: "payments",
    label: "Pagamentos",
    title: "O pagamento entra pelo evento",
    body: (
      <>
        Toque no evento e os detalhes sobem do rodapé, com Confirmação, espera e
        Pagamento logo abaixo. O valor entra em Finanças já ligado ao evento e
        ao cliente.
      </>
    ),
    scene: () => <PaymentScene device="mobile" />,
  },
  {
    key: "finances",
    label: "Finanças",
    title: "Receitas e despesas lado a lado",
    body: (
      <>
        Em Finanças, toque em Nova, escolha Receita ou Despesa e informe o
        valor. O filtro do topo separa as duas listas.
      </>
    ),
    scene: () => <FinancesScene device="mobile" />,
  },
  {
    key: "reports",
    label: "Relatórios",
    title: "O mês fechado em uma tela",
    body: (
      <>
        Relatórios soma receita, despesas e resultado do período. Receitas sobem
        e despesas descem da mesma linha, e as categorias dividem uma faixa só.
      </>
    ),
    scene: () => <ReportsScene device="mobile" />,
  },
  {
    key: "features",
    label: "Funcionalidades",
    title: "Ligue só o que você usa",
    body: (
      <>
        Em Configurações, na aba Empresa, ficam os recursos opcionais: fila de
        espera, pacotes de sessões, confirmação pelo WhatsApp e anamnese.
      </>
    ),
    scene: () => <FeaturesScene device="mobile" />,
  },
  {
    key: "sheets",
    label: "Folhas",
    title: "Arraste para fechar",
    body: (
      <>
        Formulários e detalhes abrem em folhas que sobem do rodapé. Para fechar,
        arraste a folha para baixo ou toque fora dela.
      </>
    ),
    scene: () => <SheetsScene />,
  },
  {
    key: "ready",
    label: "Pronto",
    title: "Tudo pronto para começar",
    body: (
      <>
        Comece cadastrando um cliente e marcando o primeiro evento; o resto se
        encaixa sozinho. Para rever este guia, abra o menu, toque no seu nome e
        depois na engrenagem, que abre a sua Conta.
      </>
    ),
    scene: () => <ReadyScene device="mobile" />,
  },
]

export function guideChapters(device: Device) {
  return device === "desktop" ? DESKTOP : MOBILE
}

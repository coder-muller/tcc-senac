/**
 * Service menu, vehicles and expense lines of a premium auto detailing shop.
 * Prices are in reais at the start of the seeded history; `pricing.ts` ages
 * them forward year by year.
 */

/** A solo job takes one detailer; a team job takes the whole shop. */
export type ServiceCrew = "solo" | "team"

export type Service = {
  name: string
  /** Duration bounds in minutes, always a multiple of 30. */
  minDuration: number
  maxDuration: number
  crew: ServiceCrew
  /** Base price bounds in reais, before the yearly readjustment. */
  minPrice: number
  maxPrice: number
  /** Relative frequency: washes are routine, PPF is rare. */
  weight: number
}

export const SERVICES: readonly Service[] = [
  {
    name: "Lavagem detalhada",
    minDuration: 90,
    maxDuration: 120,
    crew: "solo",
    minPrice: 420,
    maxPrice: 580,
    weight: 10,
  },
  {
    name: "Lavagem técnica com descontaminação",
    minDuration: 150,
    maxDuration: 180,
    crew: "solo",
    minPrice: 680,
    maxPrice: 920,
    weight: 8,
  },
  {
    name: "Higienização interna completa",
    minDuration: 240,
    maxDuration: 300,
    crew: "solo",
    minPrice: 1150,
    maxPrice: 1600,
    weight: 8,
  },
  {
    name: "Higienização de bancos de couro",
    minDuration: 120,
    maxDuration: 180,
    crew: "solo",
    minPrice: 780,
    maxPrice: 1050,
    weight: 5,
  },
  {
    name: "Hidratação de couro",
    minDuration: 90,
    maxDuration: 120,
    crew: "solo",
    minPrice: 640,
    maxPrice: 860,
    weight: 4,
  },
  {
    name: "Cristalização de vidros",
    minDuration: 60,
    maxDuration: 90,
    crew: "solo",
    minPrice: 560,
    maxPrice: 780,
    weight: 4,
  },
  {
    name: "Polimento de faróis",
    minDuration: 60,
    maxDuration: 90,
    crew: "solo",
    minPrice: 480,
    maxPrice: 660,
    weight: 3,
  },
  {
    name: "Revitalização de plásticos",
    minDuration: 90,
    maxDuration: 120,
    crew: "solo",
    minPrice: 560,
    maxPrice: 760,
    weight: 3,
  },
  {
    name: "Descontaminação ferrosa",
    minDuration: 120,
    maxDuration: 150,
    crew: "solo",
    minPrice: 720,
    maxPrice: 960,
    weight: 3,
  },
  {
    name: "Limpeza técnica de motor",
    minDuration: 60,
    maxDuration: 90,
    crew: "solo",
    minPrice: 480,
    maxPrice: 660,
    weight: 3,
  },
  {
    name: "Revisão de coating",
    minDuration: 120,
    maxDuration: 180,
    crew: "solo",
    minPrice: 980,
    maxPrice: 1350,
    weight: 5,
  },
  {
    name: "Polimento comercial",
    minDuration: 240,
    maxDuration: 300,
    crew: "team",
    minPrice: 2400,
    maxPrice: 3200,
    weight: 7,
  },
  {
    name: "Polimento técnico em três etapas",
    minDuration: 420,
    maxDuration: 480,
    crew: "team",
    minPrice: 3900,
    maxPrice: 5400,
    weight: 6,
  },
  {
    name: "Vitrificação de pintura",
    minDuration: 360,
    maxDuration: 420,
    crew: "team",
    minPrice: 4800,
    maxPrice: 6600,
    weight: 5,
  },
  {
    name: "Coating cerâmico 3 anos",
    minDuration: 420,
    maxDuration: 480,
    crew: "team",
    minPrice: 6300,
    maxPrice: 8400,
    weight: 5,
  },
  {
    name: "Coating cerâmico 5 anos",
    minDuration: 480,
    maxDuration: 540,
    crew: "team",
    minPrice: 7800,
    maxPrice: 9800,
    weight: 3,
  },
  {
    name: "Proteção de pintura PPF frontal",
    minDuration: 480,
    maxDuration: 540,
    crew: "team",
    minPrice: 8600,
    maxPrice: 11200,
    weight: 2,
  },
]

export const SERVICE_WEIGHTS = SERVICES.map(
  (service) => [service, service.weight] as const
)

/** Add-ons quoted on top of a bigger job, in reais at the start of history. */
export const UPSELLS: readonly { name: string; price: number }[] = [
  { name: "aplicação em rodas", price: 620 },
  { name: "vidros hidrofóbicos", price: 540 },
  { name: "tratamento de plásticos externos", price: 380 },
  { name: "impermeabilização de tecidos", price: 460 },
  { name: "polimento de faróis incluso", price: 340 },
]

export const VEHICLES: readonly string[] = [
  "Porsche Macan",
  "Porsche Cayenne",
  "BMW X1",
  "BMW X5",
  "BMW 320i",
  "Mercedes GLA 200",
  "Mercedes C180",
  "Audi A4",
  "Audi Q5",
  "Range Rover Evoque",
  "Volvo XC60",
  "Volvo XC40",
  "Jeep Compass",
  "Jeep Commander",
  "Toyota Corolla Cross",
  "Toyota SW4",
  "Honda Civic",
  "Honda HR-V",
  "Volkswagen Tiguan",
  "Volkswagen Jetta GLI",
  "Chevrolet Tracker",
  "Ram Rampage",
  "Mitsubishi Eclipse Cross",
  "Land Rover Discovery Sport",
  "Mini Cooper S",
]

export const VEHICLE_COLORS: readonly string[] = [
  "preto",
  "branco perolizado",
  "prata",
  "cinza chumbo",
  "azul metálico",
  "vermelho",
  "verde british",
  "grafite",
]

/** Wording for the recurring fixed costs, by default category name. */
export const RENT_DESCRIPTION = "Aluguel do galpão"

/** Monthly rent in reais at the start of the history. */
export const RENT_BASE = 2000

export const PAYROLL_LINES: readonly { description: string; base: number }[] = [
  { description: "Salário — Diego Sartori", base: 1400 },
  { description: "Salário — Rafael Nunes", base: 1200 },
  { description: "Pró-labore", base: 1100 },
]

export const UTILITY_LINES: readonly {
  description: string
  min: number
  max: number
}[] = [
  { description: "Energia elétrica", min: 240, max: 560 },
  { description: "Água e esgoto", min: 110, max: 240 },
  { description: "Internet e telefonia", min: 130, max: 200 },
  { description: "Vale-transporte da equipe", min: 170, max: 280 },
]

export const TAX_DESCRIPTION = "Simples Nacional"

/** Effective Simples Nacional rate, charged on the previous month's revenue. */
export const TAX_RATE = 0.06

/** Variable expense lines, grouped by the default category they belong to. */
export const VARIABLE_EXPENSES: readonly {
  category: string
  descriptions: readonly string[]
  weight: number
}[] = [
  {
    category: "Produtos",
    descriptions: [
      "Compra de coating cerâmico",
      "Reposição de polidores e boinas",
      "Shampoo automotivo e descontaminantes",
      "Selante sintético e cera de carnaúba",
      "Kit de microfibras e aplicadores",
      "Hidratante e limpador de couro",
      "Reposição de fitas e mascaramento",
    ],
    weight: 10,
  },
  {
    category: "Limpeza",
    descriptions: [
      "Materiais de limpeza do galpão",
      "Lavanderia das toalhas de secagem",
      "Descarte de resíduos",
    ],
    weight: 4,
  },
  {
    category: "Marketing",
    descriptions: [
      "Tráfego pago no Instagram",
      "Ensaio fotográfico dos serviços",
      "Impressão de cartões e adesivos",
      "Patrocínio de encontro automotivo",
    ],
    weight: 4,
  },
  {
    category: "Manutenção",
    descriptions: [
      "Revisão da politriz roto-orbital",
      "Manutenção da lavadora de alta pressão",
      "Troca de filtros do compressor",
      "Conserto do extrator de sujeira",
      "Calibração da cabine de iluminação",
      "Manutenção do elevador automotivo",
    ],
    weight: 3,
  },
]

/** Notes left on a customer's record, filled in for a fraction of them. */
export const CUSTOMER_NOTES: readonly string[] = [
  "Prefere retirar o carro no fim da tarde",
  "Sempre agenda pelo WhatsApp",
  "Pede para não usar aromatizante",
  "Deixa a chave reserva na recepção",
  "Costuma trazer os dois carros da família",
  "Só aceita horário de sábado pela manhã",
  "Indicação da concessionária",
  "Pede orçamento por escrito antes de fechar",
  "Cliente de frota — fatura no fim do mês",
  "Muito exigente com o acabamento das rodas",
]

/** Notes written into the customer history after a job. */
export const HISTORY_NOTES: readonly string[] = [
  "Retoque no para-choque dianteiro, risco leve já existente",
  "Coating renovado, próxima revisão em doze meses",
  "Cliente relatou mancha no capô após chuva, corrigida no polimento",
  "Bancos com desgaste no couro do motorista, orientado sobre hidratação",
  "Aplicado selante extra nas rodas sem custo, cortesia de fidelidade",
  "Pintura com verniz fino no teto, polimento feito em rotação reduzida",
  "Cliente pediu orçamento de PPF frontal para o próximo semestre",
  "Higienização com odor persistente no ar-condicionado, segunda passagem",
  "Trouxe o carro sujo de barro, cobrada taxa de descontaminação extra",
  "Elogiou o resultado e indicou dois amigos",
]

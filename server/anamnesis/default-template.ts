import type { AnamnesisQuestionType } from "./anamnesis-schema"

export type DefaultAnamnesisSection = {
  title: string
  questions: { label: string; type: AnamnesisQuestionType }[]
}

/** Modelo sugerido, aplicado sob demanda quando o template está vazio. */
export const defaultAnamnesisSections: DefaultAnamnesisSection[] = [
  {
    title: "Identificação",
    questions: [
      { label: "Nome", type: "short_text" },
      { label: "Data de nascimento", type: "short_text" },
      { label: "Endereço", type: "short_text" },
      { label: "CPF", type: "short_text" },
      { label: "Profissão", type: "short_text" },
      { label: "Telefone", type: "short_text" },
      { label: "Celular", type: "short_text" },
    ],
  },
  {
    title: "Queixa principal",
    questions: [
      { label: "Queixa principal / motivo da consulta", type: "long_text" },
    ],
  },
  {
    title: "Histórico médico",
    questions: [
      { label: "Está em tratamento médico?", type: "boolean_detail" },
      { label: "Está usando medicamento?", type: "boolean_detail" },
      { label: "Alergia", type: "boolean_detail" },
      { label: "Já foi operado?", type: "boolean_detail" },
      { label: "Problemas de cicatrização?", type: "boolean" },
      { label: "Problemas com anestesia?", type: "boolean" },
      { label: "Nome do médico assistente / telefone", type: "short_text" },
    ],
  },
  {
    title: "Condições de saúde",
    questions: [
      { label: "Anemia", type: "boolean" },
      { label: "Hepatite", type: "boolean" },
      { label: "HIV", type: "boolean" },
      { label: "Asma", type: "boolean" },
      { label: "Fumante", type: "boolean" },
      { label: "Alcoolista", type: "boolean" },
      { label: "Gravidez", type: "boolean" },
      { label: "Diabetes", type: "boolean" },
      { label: "Epilepsia", type: "boolean" },
      { label: "Problema hepático", type: "boolean" },
      { label: "Problema cardíaco", type: "boolean" },
      { label: "Tensão arterial", type: "boolean" },
    ],
  },
  {
    title: "Observações",
    questions: [
      { label: "Hábitos", type: "long_text" },
      { label: "Observações", type: "long_text" },
    ],
  },
]

export const DEFAULT_ANAMNESIS_TERM_TEXT = `Assumo inteira responsabilidade pelas informações aqui prestadas, bem como aceito e autorizo o profissional a realizar todos os procedimentos e execuções necessárias para meu tratamento, declarando o início, após ter sido devidamente esclarecido, de modo prévio e claro, não havendo dúvidas, sobre os próprios riscos, custos, alternativas de tratamento, consequência e demais circunstâncias que lhe são próprias, assim como comprometo-me a cumprir as orientações do profissional e arcar com os custos do tratamento.`

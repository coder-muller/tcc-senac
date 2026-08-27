import { z } from "zod"

import { parseDateValue } from "@/lib/formatters"
import { REPORT_SERIES_GROUPS } from "@/lib/reports/series"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

const dateOnlySchema = z
  .string()
  .regex(dateOnlyPattern, "Data inválida")
  .refine((value) => parseDateValue(value) !== null, "Data inválida")

export const reportSeriesGroupSchema = z.enum(
  REPORT_SERIES_GROUPS,
  "Agrupamento inválido"
)

export const getRevenueExpenseSeriesSchema = z
  .object({
    from: dateOnlySchema,
    to: dateOnlySchema,
    group: reportSeriesGroupSchema,
  })
  .refine(({ from, to }) => from <= to, {
    message: "Intervalo inválido",
    path: ["to"],
  })

export type GetRevenueExpenseSeriesInput = z.input<
  typeof getRevenueExpenseSeriesSchema
>
export type GetRevenueExpenseSeriesData = z.output<
  typeof getRevenueExpenseSeriesSchema
>

export const getCategoryBreakdownSchema = z
  .object({
    from: dateOnlySchema,
    to: dateOnlySchema,
    type: z.enum(["INCOME", "EXPENSE"], "Tipo inválido"),
  })
  .refine(({ from, to }) => from <= to, {
    message: "Intervalo inválido",
    path: ["to"],
  })

export type GetCategoryBreakdownInput = z.input<
  typeof getCategoryBreakdownSchema
>
export type GetCategoryBreakdownData = z.output<
  typeof getCategoryBreakdownSchema
>

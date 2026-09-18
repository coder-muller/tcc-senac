/** Lives apart from `use-customer-payments` so the event hooks can invalidate
 * the payment views without the two hooks importing each other. */
export const paymentsKeys = {
  all: ["payments"] as const,
  customer: (customerId: string) =>
    ["payments", "customer", customerId] as const,
  list: (
    customerId: string,
    params: { search: string; status: string; sort: string; page: number }
  ) => ["payments", "customer", customerId, "list", params] as const,
  totals: (customerId: string, search: string) =>
    ["payments", "customer", customerId, "totals", search] as const,
}

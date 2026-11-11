/**
 * Lives apart from `use-events` so the realtime provider can import it without
 * a cycle: `use-events` imports the provider for `useRealtimeConnected`.
 */
export const eventsKeys = {
  all: ["events"] as const,
  list: (params: { from: string; to: string }) => ["events", params] as const,
  permissions: ["events", "permissions"] as const,
  seriesSessions: (eventId: string) =>
    ["events", "series", eventId, "sessions"] as const,
  customerAgenda: (
    customerId: string,
    params: { search: string; filter: string; sort: string; page: number }
  ) => ["events", "customer", customerId, "agenda", params] as const,
}

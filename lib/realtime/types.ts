export const realtimeTopics = ["events", "transactions"] as const

export type RealtimeTopic = (typeof realtimeTopics)[number]

/**
 * Signals carry no domain data on purpose: the client refetches through the
 * server actions it already uses, so permissions stay in one place.
 */
export type RealtimeMessage = {
  topics: RealtimeTopic[]
  at: number
}

/** Seconds a sign-in stays recent enough for destructive account actions. */
export const SESSION_FRESH_AGE = 60 * 60 * 24

/** Client-safe twin of `isFreshSession`, to ask for a new sign-in up front. */
export function isSessionFresh(createdAt: Date | string): boolean {
  return Date.now() - new Date(createdAt).getTime() < SESSION_FRESH_AGE * 1000
}

/**
 * The public confirmation link carries this instead of the event id: it is
 * unguessable, so it reveals nothing and cannot be walked to other bookings.
 */
export function createConfirmationToken() {
  return crypto.randomUUID().replaceAll("-", "")
}

import { roleCan, type PermissionRequest } from "@/lib/auth/role-can"

/**
 * An installment behind an event is part of that event, and the organization
 * governs it with the event permission: a member who runs the agenda settles
 * what the agenda produced.
 *
 * An installment booked straight on a customer has no event to borrow that
 * claim from. It is a receivable, and paying or undoing it writes a row in
 * `transactions`, so it follows the transaction permission the same way the
 * action that created it does. Without this, a member could settle money they
 * are not allowed to record.
 *
 * This guard covers settling, undoing and deleting. Changing the amount of an
 * installment is stricter and is checked on its own in
 * `updateEventInstallment`: it takes the transaction permission for any
 * installment, event-backed or not.
 */
export function requireInstallmentPermission(
  installment: { eventId: string | null },
  role: string,
  permissions: PermissionRequest,
  deniedMessage: string
): { error: string } | null {
  if (installment.eventId) {
    return null
  }

  return roleCan(role, permissions) ? null : { error: deniedMessage }
}

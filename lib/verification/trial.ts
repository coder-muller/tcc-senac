import { addDays } from "date-fns"

export const TRIAL_DAYS = 7

export function trialEndsAt(trialStartedAt: Date): Date {
  return addDays(trialStartedAt, TRIAL_DAYS)
}

export function isTrialRunning(
  trialStartedAt: Date | null,
  now = new Date()
): boolean {
  if (!trialStartedAt) return false

  return now.getTime() < trialEndsAt(trialStartedAt).getTime()
}

export type OrganizationAccess =
  | { status: "verified" }
  | { status: "trial"; endsAt: Date }
  | { status: "blocked" }

/** An organization follows its owner; `null` (no owner row) is never locked out. */
export function resolveOrganizationAccess(
  owner: { verifiedAt: Date | null; trialStartedAt: Date | null } | null,
  now = new Date()
): OrganizationAccess {
  if (!owner) return { status: "verified" }

  if (owner.verifiedAt) return { status: "verified" }

  if (owner.trialStartedAt && isTrialRunning(owner.trialStartedAt, now)) {
    return { status: "trial", endsAt: trialEndsAt(owner.trialStartedAt) }
  }

  return { status: "blocked" }
}

import { asc, eq } from "drizzle-orm"
import { cookies, headers } from "next/headers"

import { ActiveOrganizationSync } from "@/components/layout/active-organization-sync"
import { AppShell } from "@/components/layout/app-shell"
import { Onboarding } from "@/components/protected/onboarding/onboarding"
import { QueryProvider } from "@/components/providers/query-provider"
import { RealtimeProvider } from "@/components/providers/realtime-provider"
import { auth } from "@/lib/auth/server"
import { requireSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { members, organizations } from "@/lib/db/schema"
import { env } from "@/lib/env"
import { getPendingInvitations } from "@/server/organizations/get-pending-invitations"
import {
  getOrganizationsAccess,
  getUserVerification,
} from "@/server/verification/get-organization-access"

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, session } = await requireSession()

  // The membership list and the user's verification both hang off the user id
  // alone, so they go out together; only the access check needs the list.
  const [membershipRows, verification] = await Promise.all([
    db
      .select({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        logo: organizations.logo,
      })
      .from(members)
      .innerJoin(organizations, eq(members.organizationId, organizations.id))
      .where(eq(members.userId, user.id))
      .orderBy(asc(members.createdAt)),
    getUserVerification(user.id),
  ])

  // An organization whose owner is unverified past the trial drops out of the
  // shell; with none left, the user lands on the verification screen.
  const access = await getOrganizationsAccess(
    membershipRows.map((org) => org.id)
  )
  const openRows = membershipRows.filter(
    (org) => access.get(org.id)?.status !== "blocked"
  )
  // The create form depends on this user alone: a verified member, or one
  // whose own trial is still unclaimed, can always start a company.
  const canCreateOrganization =
    Boolean(verification?.verifiedAt) || !verification?.trialStartedAt
  const verificationReason = canCreateOrganization
    ? null
    : membershipRows.length > 0
      ? "trial-ended"
      : "trial-used"

  if (openRows.length === 0) {
    const invitations = await getPendingInvitations({ limit: 100 })

    return (
      <QueryProvider>
        <Onboarding
          user={{ name: user.name, email: user.email, image: user.image }}
          invitations={"data" in invitations ? invitations.data : []}
          verification={
            verificationReason
              ? {
                  reason: verificationReason,
                  supportWhatsapp: env.SUPPORT_WHATSAPP ?? null,
                }
              : undefined
          }
        />
      </QueryProvider>
    )
  }

  let activeOrganizationId = session.activeOrganizationId
  const activeIsValid =
    activeOrganizationId &&
    openRows.some((org) => org.id === activeOrganizationId)

  if (!activeIsValid) {
    activeOrganizationId = openRows[0].id
    try {
      await auth.api.setActiveOrganization({
        body: { organizationId: activeOrganizationId },
        headers: await headers(),
      })
    } catch {
      // Still render with the resolved membership; cookie may catch up next request.
    }
  }

  const resolvedOrganizationId = activeOrganizationId ?? openRows[0].id
  const cookieStore = await cookies()
  const defaultSidebarOpen = cookieStore.get("sidebar_state")?.value !== "false"

  return (
    <QueryProvider>
      <ActiveOrganizationSync activeOrganizationId={resolvedOrganizationId} />
      <RealtimeProvider organizationId={resolvedOrganizationId}>
        <AppShell
          user={{
            name: user.name,
            email: user.email,
            image: user.image,
            role: user.role,
          }}
          organizations={openRows}
          activeOrganizationId={resolvedOrganizationId}
          defaultSidebarOpen={defaultSidebarOpen}
        >
          {children}
        </AppShell>
      </RealtimeProvider>
    </QueryProvider>
  )
}

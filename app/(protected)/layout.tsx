import { asc, eq } from "drizzle-orm"
import { cookies, headers } from "next/headers"

import { ActiveOrganizationSync } from "@/components/layout/active-organization-sync"
import { AppShell } from "@/components/layout/app-shell"
import { ImpersonationBar } from "@/components/layout/impersonation-bar"
import { Onboarding } from "@/components/protected/onboarding/onboarding"
import { QueryProvider } from "@/components/providers/query-provider"
import { RealtimeProvider } from "@/components/providers/realtime-provider"
import { auth } from "@/lib/auth/server"
import { requireSession } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { members, organizations } from "@/lib/db/schema"
import { getPendingInvitations } from "@/server/organizations/get-pending-invitations"

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, session } = await requireSession()
  const isImpersonating = Boolean(session.impersonatedBy)

  const membershipRows = await db
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      logo: organizations.logo,
    })
    .from(members)
    .innerJoin(organizations, eq(members.organizationId, organizations.id))
    .where(eq(members.userId, user.id))
    .orderBy(asc(members.createdAt))

  if (membershipRows.length === 0) {
    const invitations = await getPendingInvitations({ limit: 100 })

    return (
      <QueryProvider>
        {isImpersonating ? (
          <ImpersonationBar
            userName={user.name}
            expiresAt={session.expiresAt.toISOString()}
          />
        ) : null}
        <div data-impersonating={isImpersonating ? "page" : undefined}>
          <Onboarding
            user={{ name: user.name, email: user.email, image: user.image }}
            invitations={"data" in invitations ? invitations.data : []}
          />
        </div>
      </QueryProvider>
    )
  }

  let activeOrganizationId = session.activeOrganizationId
  const activeIsValid =
    activeOrganizationId &&
    membershipRows.some((org) => org.id === activeOrganizationId)

  if (!activeIsValid) {
    activeOrganizationId = membershipRows[0].id
    try {
      await auth.api.setActiveOrganization({
        body: { organizationId: activeOrganizationId },
        headers: await headers(),
      })
    } catch {
      // Still render with the resolved membership; cookie may catch up next request.
    }
  }

  const resolvedOrganizationId = activeOrganizationId ?? membershipRows[0].id
  const cookieStore = await cookies()
  const defaultSidebarOpen = cookieStore.get("sidebar_state")?.value !== "false"

  return (
    <QueryProvider>
      {isImpersonating ? (
        <ImpersonationBar
          userName={user.name}
          expiresAt={session.expiresAt.toISOString()}
        />
      ) : null}
      <ActiveOrganizationSync activeOrganizationId={resolvedOrganizationId} />
      <RealtimeProvider organizationId={resolvedOrganizationId}>
        <AppShell
          user={{
            name: user.name,
            email: user.email,
            image: user.image,
            role: user.role,
          }}
          organizations={membershipRows}
          activeOrganizationId={resolvedOrganizationId}
          defaultSidebarOpen={defaultSidebarOpen}
          isImpersonating={isImpersonating}
        >
          {children}
        </AppShell>
      </RealtimeProvider>
    </QueryProvider>
  )
}

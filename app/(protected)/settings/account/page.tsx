import type { CSSProperties } from "react"

import { DangerZoneCard } from "@/components/protected/account/danger-zone-card"
import { ProfileCard } from "@/components/protected/account/profile-card"
import { SessionsCard } from "@/components/protected/account/sessions-card"
import { UserInfoForm } from "@/components/protected/account/user-info-form"
import { WelcomeGuideCard } from "@/components/protected/account/welcome-guide-card"
import { SettingsPageHeader } from "@/components/protected/settings/settings-page-header"
import { requireSession } from "@/lib/auth/session"
import { getOwnedOrganizations } from "@/server/account/get-owned-organizations"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

export default async function AccountSettingsPage() {
  const { user } = await requireSession()
  const ownedOrganizationsResult = await getOwnedOrganizations()
  const ownedOrganizations =
    "data" in ownedOrganizationsResult ? ownedOrganizationsResult.data : []
  const ownedOrganizationsError =
    "error" in ownedOrganizationsResult ? ownedOrganizationsResult.error : null

  return (
    <div className="flex w-full flex-col gap-4">
      <SettingsPageHeader
        title="Conta"
        description="Seu perfil, sessões e dados pessoais."
      />

      <div className="list-enter" style={enterStyle(2)}>
        <ProfileCard
          name={user.name}
          email={user.email}
          image={user.image ?? null}
          createdAt={user.createdAt}
        />
      </div>

      <div className="list-enter" style={enterStyle(3)}>
        <UserInfoForm userName={user.name} userEmail={user.email} />
      </div>

      <div className="list-enter" style={enterStyle(4)}>
        <SessionsCard />
      </div>

      <div className="list-enter" style={enterStyle(5)}>
        <WelcomeGuideCard />
      </div>

      <div className="list-enter" style={enterStyle(6)}>
        <DangerZoneCard
          userEmail={user.email}
          ownedOrganizations={ownedOrganizations}
          ownedOrganizationsError={ownedOrganizationsError}
        />
      </div>
    </div>
  )
}

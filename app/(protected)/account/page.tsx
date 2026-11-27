import { Suspense } from "react"

import { SignInErrorToast } from "@/components/auth/sign-in-error-toast"

import { DangerZoneCard } from "@/components/protected/account/danger-zone-card"
import { LoginMethodsCard } from "@/components/protected/account/login-methods-card"
import { ProfileCard } from "@/components/protected/account/profile-card"
import { SessionsCard } from "@/components/protected/account/sessions-card"
import { WelcomeGuideCard } from "@/components/protected/account/welcome-guide-card"
import { SettingsPageHeader } from "@/components/protected/settings/settings-page-header"
import { SettingsSection } from "@/components/protected/settings/shared/settings-section"
import { requireSession } from "@/lib/auth/session"
import { getOwnedOrganizations } from "@/server/account/get-owned-organizations"

export default async function AccountPage() {
  const { user, session } = await requireSession()
  const ownedOrganizationsResult = await getOwnedOrganizations()
  const ownedOrganizations =
    "data" in ownedOrganizationsResult ? ownedOrganizationsResult.data : []
  const ownedOrganizationsError =
    "error" in ownedOrganizationsResult ? ownedOrganizationsResult.error : null

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col">
      {/* Failed sign-ins again and failed links come back with `?error=`. */}
      <Suspense fallback={null}>
        <SignInErrorToast title="Não foi possível concluir" />
      </Suspense>

      <SettingsPageHeader
        title="Conta"
        description="Seu perfil, métodos de login e sessões."
      />

      <div className="divide-y">
        <SettingsSection
          id="account-profile"
          index={2}
          title="Perfil"
          description="Seu nome, seu email e sua foto no Moment."
        >
          <ProfileCard
            user={{
              name: user.name,
              email: user.email,
              image: user.image ?? null,
              createdAt: user.createdAt,
            }}
            sessionCreatedAt={session.createdAt}
          />
        </SettingsSection>

        <SettingsSection
          id="account-login-methods"
          index={3}
          title="Métodos de login"
          description="Formas de entrar na sua conta. Google e GitHub com o mesmo email são unidos à conta."
        >
          <Suspense fallback={null}>
            <LoginMethodsCard
              sessionCreatedAt={session.createdAt}
              email={user.email}
            />
          </Suspense>
        </SettingsSection>

        <SettingsSection
          id="account-sessions"
          index={4}
          title="Sessões"
          description="Dispositivos conectados à sua conta. Encerre os que você não reconhece."
        >
          <SessionsCard />
        </SettingsSection>

        <SettingsSection
          id="account-guide"
          index={5}
          title="Guia de boas-vindas"
          description="O tour do seu primeiro acesso, para rever quando quiser."
        >
          <WelcomeGuideCard />
        </SettingsSection>

        <SettingsSection
          id="account-danger"
          index={6}
          title="Zona de perigo"
          description="Ações permanentes que não podem ser desfeitas."
        >
          <DangerZoneCard
            userEmail={user.email}
            sessionCreatedAt={session.createdAt}
            ownedOrganizations={ownedOrganizations}
            ownedOrganizationsError={ownedOrganizationsError}
          />
        </SettingsSection>
      </div>
    </div>
  )
}

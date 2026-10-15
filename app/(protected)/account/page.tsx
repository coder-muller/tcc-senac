import { Suspense } from "react"

import { SignInErrorToast } from "@/components/auth/sign-in-error-toast"

import { DangerZoneCard } from "@/components/protected/account/danger-zone-card"
import { LoginMethodsCard } from "@/components/protected/account/login-methods-card"
import { ProfileCard } from "@/components/protected/account/profile-card"
import { SessionsCard } from "@/components/protected/account/sessions-card"
import { WelcomeGuideCard } from "@/components/protected/account/welcome-guide-card"
import { WhatsNewCard } from "@/components/protected/account/whats-new-card"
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
          description="Seu nome no Moment. Email e foto vêm do seu método de login."
        >
          <ProfileCard
            user={{
              name: user.name,
              email: user.email,
              image: user.image ?? null,
              createdAt: user.createdAt,
            }}
          />
        </SettingsSection>

        <SettingsSection
          id="account-login-methods"
          index={3}
          title="Métodos de login"
          description="Provedores que você pode usar para entrar. Contas com o mesmo email são unidas."
        >
          <Suspense fallback={null}>
            <LoginMethodsCard sessionCreatedAt={session.createdAt} />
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
          id="account-whats-new"
          index={6}
          title="Novidades"
          description="O que mudou na última versão do Moment."
        >
          <WhatsNewCard />
        </SettingsSection>

        <SettingsSection
          id="account-danger"
          index={7}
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

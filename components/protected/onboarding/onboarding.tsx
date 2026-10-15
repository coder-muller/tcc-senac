"use client"

import { useRouter } from "next/navigation"
import { CreateOrganizationForm } from "@/components/protected/organizations/create-organization-form"
import { Button } from "@/components/ui/button"
import { LogoIcon } from "@/components/ui/logo-icon"
import { usePendingInvitations } from "@/hooks/use-organizations"
import { authClient } from "@/lib/auth/client"
import type { PendingInvitation } from "@/server/organizations/organization-schema"

import { InvitationList } from "./invitation-list"
import {
  VerificationNotice,
  type VerificationReason,
} from "./verification-notice"
import { HugeiconsIcon } from "@hugeicons/react"
import { Logout01Icon } from "@hugeicons/core-free-icons"

type OnboardingProps = {
  user: { name: string; email: string; image?: string | null }
  invitations: PendingInvitation[]
  /** Set when the user cannot create an organization until verified. */
  verification?: {
    reason: VerificationReason
    supportWhatsapp: string | null
  }
}

const enterClassName =
  "animate-in duration-500 ease-out-quart fade-in-0 slide-in-from-bottom-3 [animation-fill-mode:backwards] motion-reduce:animate-none"

export function Onboarding({
  user,
  invitations,
  verification,
}: OnboardingProps) {
  const router = useRouter()
  const { data } = usePendingInvitations(invitations)
  const pendingInvitations = data ?? invitations
  const hasInvitations = pendingInvitations.length > 0

  async function handleSignOut() {
    await authClient.signOut()
    router.push("/sign-in")
  }

  return (
    <div className="relative flex min-h-svh flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,black,transparent)] text-foreground/40"
        style={{
          backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
          backgroundSize: "24px 24px",
          opacity: 0.08,
        }}
      />

      <header className="relative flex items-center justify-between p-4">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-[inset_0_1px_0_0_oklch(1_0_0/0.14)]">
            <LogoIcon className="size-4" />
          </div>
          <span className="text-sm leading-none font-bold tracking-tight">
            Moment
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-sm text-muted-foreground sm:block">
            {user.email}
          </span>
          <Button variant="ghost" size="sm" onClick={handleSignOut}>
            <HugeiconsIcon
              icon={Logout01Icon}
              strokeWidth={2}
              className="size-4"
              aria-hidden
            />
            Sair
          </Button>
        </div>
      </header>

      <main className="relative flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-sm space-y-6 pb-16">
          <div className="space-y-2">
            <h1
              className={`text-3xl leading-none font-semibold tracking-tight ${enterClassName}`}
            >
              {verification
                ? "Vamos verificar sua conta"
                : hasInvitations
                  ? `Bem-vindo, ${user.name.split(" ")[0]}!`
                  : "Crie sua empresa"}
            </h1>
            {verification ? null : (
              <p
                className={`text-pretty text-muted-foreground ${enterClassName}`}
                style={{ animationDelay: "75ms" }}
              >
                {hasInvitations
                  ? "Entre em uma empresa existente ou crie a sua."
                  : "É onde sua equipe e seus agendamentos vão morar."}
              </p>
            )}
          </div>

          {verification ? (
            <div className={enterClassName} style={{ animationDelay: "75ms" }}>
              <VerificationNotice
                reason={verification.reason}
                email={user.email}
                supportWhatsapp={verification.supportWhatsapp}
              />
            </div>
          ) : null}

          {hasInvitations ? (
            <>
              <div
                className={`space-y-2 ${enterClassName}`}
                style={{ animationDelay: "150ms" }}
              >
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Convites pendentes
                </p>
                <InvitationList invitations={pendingInvitations} />
              </div>

              <div
                className={`flex items-center gap-3 ${enterClassName}`}
                style={{ animationDelay: "225ms" }}
              >
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground">
                  {verification
                    ? "ou entre em uma empresa"
                    : "ou crie uma nova empresa"}
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>
            </>
          ) : null}

          {verification ? null : (
            <div
              className={enterClassName}
              style={{ animationDelay: hasInvitations ? "300ms" : "150ms" }}
            >
              <CreateOrganizationForm autoFocus={!hasInvitations} />
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

"use client"

import type { CSSProperties } from "react"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { Logout01Icon } from "@hugeicons/core-free-icons"

import { CreateOrganizationForm } from "@/components/protected/organizations/create-organization-form"
import { Button } from "@/components/ui/button"
import { usePendingInvitations } from "@/hooks/use-organizations"
import { authClient } from "@/lib/auth/client"
import type { PendingInvitation } from "@/server/organizations/organization-schema"

import { AssemblingMark } from "./assembling-mark"
import { InvitationList } from "./invitation-list"
import {
  VerificationNotice,
  type VerificationReason,
} from "./verification-notice"

type OnboardingProps = {
  user: { name: string; email: string; image?: string | null }
  invitations: PendingInvitation[]
  /** Set when the user cannot create an organization until verified. */
  verification?: {
    reason: VerificationReason
    supportWhatsapp: string | null
  }
}

const enterClassName = "animate-rise motion-reduce:animate-quiet-fade"

/** The text follows the mark while its last bars are still landing. */
function enterDelay(step: number): CSSProperties {
  return { animationDelay: `${240 + step * 80}ms` }
}

/** Hour lines and day columns, the grid the mark's bars belong to. */
const calendarGrid: CSSProperties = {
  backgroundImage:
    "linear-gradient(to bottom, currentColor 1px, transparent 1px), linear-gradient(to right, currentColor 1px, transparent 1px)",
  backgroundSize: "100% 56px, 160px 100%",
  backgroundPosition: "0 -1px, -1px 0",
}

export function Onboarding({
  user,
  invitations,
  verification,
}: OnboardingProps) {
  const router = useRouter()
  const { data } = usePendingInvitations(invitations)
  const pendingInvitations = data ?? invitations
  const hasInvitations = pendingInvitations.length > 0
  const firstName = user.name.split(" ")[0]

  async function handleSignOut() {
    await authClient.signOut()
    router.push("/sign-in")
  }

  const title = verification
    ? "Vamos verificar sua conta"
    : hasInvitations
      ? `Bem-vindo, ${firstName}`
      : "Crie sua empresa"

  const description = verification
    ? null
    : hasInvitations
      ? "Crie a sua empresa ou entre em uma que já te convidou."
      : "É onde sua equipe, seus clientes e sua agenda vão morar."

  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-hidden bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_45%,black,transparent)] text-foreground opacity-[0.05]"
        style={calendarGrid}
      />

      <header className="flex items-center justify-end gap-3 p-4">
        <span className="hidden truncate text-sm text-muted-foreground sm:block">
          {user.email}
        </span>
        <Button variant="ghost" size="sm" onClick={handleSignOut}>
          <HugeiconsIcon
            icon={Logout01Icon}
            strokeWidth={2}
            data-icon="inline-start"
            aria-hidden
          />
          Sair
        </Button>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-24">
        <div className="flex w-full max-w-sm flex-col gap-8">
          <div className="flex flex-col gap-6">
            <AssemblingMark className="size-8 text-foreground" />

            <div className="flex flex-col gap-2">
              <h1
                className={`text-3xl leading-tight font-semibold tracking-tight text-balance ${enterClassName}`}
                style={enterDelay(0)}
              >
                {title}
              </h1>
              {description ? (
                <p
                  className={`text-pretty text-muted-foreground ${enterClassName}`}
                  style={enterDelay(1)}
                >
                  {description}
                </p>
              ) : null}
            </div>
          </div>

          <div className={enterClassName} style={enterDelay(2)}>
            {verification ? (
              <VerificationNotice
                reason={verification.reason}
                email={user.email}
                supportWhatsapp={verification.supportWhatsapp}
              />
            ) : (
              <div className="rounded-2xl border bg-card p-6 shadow-xs">
                <CreateOrganizationForm autoFocus={!hasInvitations} />
              </div>
            )}
          </div>

          {hasInvitations ? (
            <section
              aria-labelledby="pending-invitations"
              className={`flex flex-col gap-3 ${enterClassName}`}
              style={enterDelay(3)}
            >
              <h2
                id="pending-invitations"
                className="text-sm font-medium text-muted-foreground"
              >
                {verification
                  ? "Enquanto isso, você pode entrar em uma empresa"
                  : "Ou entre em uma empresa que te convidou"}
              </h2>
              <InvitationList invitations={pendingInvitations} />
            </section>
          ) : null}
        </div>
      </main>
    </div>
  )
}

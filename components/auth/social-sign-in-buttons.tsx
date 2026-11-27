"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { toast } from "sonner"

import {
  socialProviders,
  type SocialProvider,
  type SocialProviderId,
} from "@/components/auth/social-providers"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { authHref } from "@/components/auth/safe-next"
import { authClient } from "@/lib/auth/client"

const LOADING_FALLBACK_MS = 4000

function noopSubscribe() {
  return () => {}
}

export function SocialSignInButtons({
  callbackPath = "/dashboard",
  next = null,
}: {
  callbackPath?: string
  /** The `next` param, so a failed provider flow lands back with it intact. */
  next?: string | null
}) {
  // The cookie only changes after a sign-in, which leaves the page, so there
  // is nothing to subscribe to; the server snapshot keeps hydration stable.
  const lastUsed = useSyncExternalStore(
    noopSubscribe,
    () => authClient.getLastUsedLoginMethod(),
    () => null
  )
  const [pending, setPending] = useState<SocialProviderId | null>(null)
  const fallbackTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current)
      }
    }
  }, [])

  async function handleSignIn({ id, label }: SocialProvider) {
    if (pending) return
    setPending(id)

    const { error } = await authClient.signIn.social({
      provider: id,
      callbackURL: callbackPath,
      // Better Auth appends `error` and `error_description` to this URL.
      errorCallbackURL: authHref("/sign-in", { next }),
    })

    if (error) {
      setPending(null)
      toast.error(`Não foi possível entrar com o ${label}`, {
        description: error.message,
      })
      return
    }

    // Better Auth navigates away on success; if it does not, give the
    // buttons back.
    fallbackTimerRef.current = window.setTimeout(() => {
      fallbackTimerRef.current = null
      setPending(null)
    }, LOADING_FALLBACK_MS)
  }

  return (
    <div className="flex flex-col gap-3">
      {socialProviders.map((provider) => {
        const { id, label, icon: Icon } = provider
        const isLoading = pending === id
        const isLastUsed = lastUsed === id

        return (
          <Button
            key={id}
            type="button"
            size="lg"
            variant={isLastUsed ? "default" : "outline"}
            className="relative h-11 w-full"
            disabled={pending !== null}
            aria-busy={isLoading}
            onClick={() => handleSignIn(provider)}
          >
            {isLoading ? <Spinner aria-hidden /> : <Icon />}
            Continuar com {label}
            {isLastUsed ? (
              <Badge
                variant="outline"
                className="absolute -top-2.5 right-3 bg-background text-muted-foreground"
              >
                Usado por último
              </Badge>
            ) : null}
          </Button>
        )
      })}
    </div>
  )
}

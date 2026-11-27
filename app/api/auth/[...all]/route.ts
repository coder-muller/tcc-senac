import { toNextJsHandler } from "better-auth/next-js"

import { auth } from "@/lib/auth/server"

const handler = toNextJsHandler(auth)

/**
 * The organization/admin plugins also expose HTTP endpoints that skip the rules
 * enforced in `server/**` actions (owner protection, fresh session, blocked
 * orgs, R2 cleanup, invitation visibility). The browser only needs the routes
 * below; everything else is answered with 404. Only the public sign-in,
 * sign-up, verification and password-reset flows are open: password/email
 * changes and set-password go through server actions (fresh session, own
 * account), never this route. `auth.api.*` calls made by the
 * server actions do not go through this route.
 */
const ALLOWED_ROUTES: Record<string, ReadonlySet<string>> = {
  GET: new Set(["/get-session", "/error", "/ok"]),
  POST: new Set([
    "/sign-in/social",
    "/sign-out",
    "/link-social",
    "/sign-up/email",
    "/sign-in/email",
    "/sign-in/email-otp",
    "/email-otp/send-verification-otp",
    "/email-otp/verify-email",
    "/email-otp/request-password-reset",
    "/email-otp/reset-password",
  ]),
}

const OAUTH_CALLBACK = /^\/callback\/(github|google)$/

const BASE_PATH = "/api/auth"

function isAllowed(request: Request): boolean {
  // Same normalization as better-auth's router: drop query and trailing slashes.
  const pathname = new URL(request.url).pathname.replace(/\/+$/, "")

  if (!pathname.startsWith(`${BASE_PATH}/`)) {
    return false
  }

  const path = pathname.slice(BASE_PATH.length)

  if (request.method === "GET" || request.method === "POST") {
    if (OAUTH_CALLBACK.test(path)) {
      return true
    }

    return ALLOWED_ROUTES[request.method].has(path)
  }

  return false
}

const notFound = () => new Response("Not Found", { status: 404 })

export async function GET(request: Request) {
  return isAllowed(request) ? handler.GET(request) : notFound()
}

export async function POST(request: Request) {
  return isAllowed(request) ? handler.POST(request) : notFound()
}

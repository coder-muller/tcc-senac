import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { APIError, createAuthMiddleware } from "better-auth/api"
import { nextCookies } from "better-auth/next-js"
import { admin, lastLoginMethod, organization } from "better-auth/plugins"

import { SESSION_FRESH_AGE } from "@/lib/auth/fresh-age"
import { ac, organizationRoles } from "@/lib/auth/permissions"
import { db } from "@/lib/db"
import * as schema from "@/lib/db/schema"
import { env } from "@/lib/env"
import { DICEBEAR_LOGO_PREFIX } from "@/lib/organizations/default-organization-logo"
import { avatarKeyPrefix } from "@/lib/storage/avatar-policy"
import { deleteObjectsWithPrefix } from "@/lib/storage/objects"
import { deleteOwnedOrganizations } from "@/server/account/delete-owned-organizations"
import {
  assertCanInvite,
  claimOrganizationCreation,
} from "@/server/verification/organization-hooks"

export const auth = betterAuth({
  appName: "Moment",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,

  session: {
    /** How recent a sign-in must be to run destructive actions. */
    freshAge: SESSION_FRESH_AGE,
  },

  database: drizzleAdapter(db, {
    provider: "pg",
    usePlural: true,
    schema,
  }),

  /** Same-email accounts are joined, and linking by hand needs the same email. */
  account: {
    accountLinking: { enabled: true },
  },

  socialProviders: {
    github: {
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
    },
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      /** Lets the user pick between the accounts signed in on the browser. */
      prompt: "select_account",
    },
  },

  user: {
    /** Set by a platform admin; until then the user runs on a 7-day trial. */
    additionalFields: {
      verifiedAt: { type: "date", required: false, input: false },
      trialStartedAt: { type: "date", required: false, input: false },
    },
    deleteUser: {
      enabled: true,
      beforeDelete: async (user) => {
        await deleteOwnedOrganizations(user.id)
      },
      afterDelete: async (user) => {
        try {
          await deleteObjectsWithPrefix(avatarKeyPrefix("users", user.id))
        } catch {
          // the account is gone; leftover avatar objects are unreachable
        }
      },
    },
  },

  hooks: {
    /** Avatars only change through our upload actions, never a client-set URL. */
    before: createAuthMiddleware(async (ctx) => {
      const body: unknown = ctx.body

      if (!body || typeof body !== "object") {
        return
      }

      const data = "data" in body ? body.data : undefined
      const createLogo = "logo" in body ? body.logo : undefined
      const setsImage = ctx.path === "/update-user" && "image" in body
      const setsLogo =
        ctx.path === "/organization/update" &&
        typeof data === "object" &&
        data !== null &&
        "logo" in data
      // createOrganization starts every company with a random DiceBear logo.
      const createsWithLogo =
        ctx.path === "/organization/create" &&
        createLogo != null &&
        !(
          typeof createLogo === "string" &&
          createLogo.startsWith(DICEBEAR_LOGO_PREFIX)
        )

      if (setsImage || setsLogo || createsWithLogo) {
        throw new APIError("BAD_REQUEST", {
          message: "A imagem só pode ser alterada pelo envio de arquivo",
        })
      }
    }),
  },

  plugins: [
    organization({
      ac,
      roles: organizationRoles,
      organizationHooks: {
        beforeCreateOrganization: async ({ user }) => {
          await claimOrganizationCreation(user.id)
        },
        beforeCreateInvitation: async ({ organization }) => {
          await assertCanInvite(organization.id)
        },
      },
    }),
    admin(),
    /** The last login method lives only in a cookie (no database column). */
    lastLoginMethod(),
    nextCookies(),
  ],
})

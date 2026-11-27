import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { APIError, createAuthMiddleware } from "better-auth/api"
import { nextCookies } from "better-auth/next-js"
import {
  admin,
  emailOTP,
  lastLoginMethod,
  organization,
} from "better-auth/plugins"
import { eq, inArray } from "drizzle-orm"

import {
  OTP_EXPIRES_IN_SECONDS,
  OTP_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/lib/auth/credential-schemas"
import { SESSION_FRESH_AGE } from "@/lib/auth/fresh-age"
import { ac, organizationRoles } from "@/lib/auth/permissions"
import { db } from "@/lib/db"
import * as schema from "@/lib/db/schema"
import { sendOtpEmail } from "@/lib/email/send-otp-email"
import { env } from "@/lib/env"
import { DICEBEAR_LOGO_PREFIX } from "@/lib/organizations/default-organization-logo"
import { avatarKeyPrefix } from "@/lib/storage/avatar-policy"
import { deleteObjectsWithPrefix } from "@/lib/storage/objects"
import { deleteOwnedOrganizations } from "@/server/account/delete-owned-organizations"
import {
  assertCanInvite,
  claimOrganizationCreation,
} from "@/server/verification/organization-hooks"

/**
 * An unverified, password-only user with no organization has proven nothing,
 * so a new sign-up on its email takes it over instead of resending a code
 * that would verify the attacker's password. Dependents cascade on user delete.
 */
async function replaceUnprovenAccount(email: string) {
  const user = await db.query.users.findFirst({
    where: eq(schema.users.email, email),
    with: { accounts: true, members: true },
  })

  if (
    !user ||
    user.emailVerified ||
    user.members.length > 0 ||
    user.accounts.some((account) => account.providerId !== "credential")
  ) {
    return
  }

  await db.transaction(async (tx) => {
    await tx
      .delete(schema.verifications)
      .where(
        inArray(schema.verifications.identifier, [
          `email-verification-otp-${email}`,
          `sign-in-otp-${email}`,
          `forget-password-otp-${email}`,
          `change-email-otp-${email}`,
        ])
      )
    await tx.delete(schema.users).where(eq(schema.users.id, user.id))
  })
}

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

  /**
   * Same-email accounts are joined, and linking by hand needs the same email.
   *
   * Pre-account takeover (password signed up on a victim's email, never
   * verified): `requireLocalEmailVerified` (default true, keep it) blocks
   * Google/GitHub linking into an unverified user. Signing up again with that
   * email replaces the unproven account (see `replaceUnprovenAccount`), and
   * "Entrar com código" wipes its access (`revokeUnprovenAccountAccess`).
   * Password reset by code replaces the password; it does not revoke it.
   */
  account: {
    accountLinking: { enabled: true },
  },

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
    revokeSessionsOnPasswordReset: true,
  },

  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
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
    /**
     * Sign-up replaces an unproven password account on the same email, and
     * avatars only change through our upload actions, never a client-set URL.
     */
    before: createAuthMiddleware(async (ctx) => {
      const body: unknown = ctx.body

      if (!body || typeof body !== "object") {
        return
      }

      if (
        ctx.path === "/sign-up/email" &&
        "email" in body &&
        typeof body.email === "string"
      ) {
        await replaceUnprovenAccount(body.email.trim().toLowerCase())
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
    emailOTP({
      otpLength: OTP_LENGTH,
      expiresIn: OTP_EXPIRES_IN_SECONDS,
      allowedAttempts: 5,
      storeOTP: "hashed",
      /**
       * Routes the core email verification (sign-up, unverified sign-in)
       * through the OTP. The core `sendOnSignUp` already sends it, so the
       * plugin's own sign-up hook stays off: exactly one email per sign-up.
       */
      overrideDefaultEmailVerification: true,
      sendVerificationOnSignUp: false,
      /** "Entrar com código" only for existing accounts. */
      disableSignUp: true,
      changeEmail: { enabled: true },
      sendVerificationOTP: async ({ email, otp, type }) => {
        await sendOtpEmail({ email, otp, type })
      },
    }),
    /** The last login method lives only in a cookie (no database column). */
    lastLoginMethod(),
    nextCookies(),
  ],
})

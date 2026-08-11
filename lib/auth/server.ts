import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { nextCookies } from "better-auth/next-js"
import { admin, organization } from "better-auth/plugins"

import { ac, organizationRoles } from "@/lib/auth/permissions"
import { db } from "@/lib/db"
import * as schema from "@/lib/db/schema"
import { env } from "@/lib/env"
import { deleteOwnedOrganizations } from "@/server/account/delete-owned-organizations"

export const auth = betterAuth({
  appName: "Moment",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,

  session: {
    /** How recent a sign-in must be to run destructive actions. */
    freshAge: 60 * 60 * 24,
  },

  database: drizzleAdapter(db, {
    provider: "pg",
    usePlural: true,
    schema,
  }),

  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    },
  },

  user: {
    deleteUser: {
      enabled: true,
      beforeDelete: async (user) => {
        await deleteOwnedOrganizations(user.id)
      },
    },
  },

  plugins: [
    organization({
      ac,
      roles: organizationRoles,
    }),
    admin(),
    nextCookies(),
  ],
})

# Moment

## About

Moment is a scheduling app in development. It offers a minimalist calendar for managing clients, events, documents, and event history — built for businesses that need simple, practical event organization.

## Current state

Auth shell and multi-tenant org foundation are in place:

- **Auth** — Better Auth with Google OAuth, `organization` and `admin` plugins, Drizzle/Postgres adapter
- **Session** — `requireSession` / `getSession` helpers; protected routes redirect to `/sign-in`
- **Onboarding** — users without membership create an org or accept invitations
- **App shell** — collapsible sidebar (cookie-hydrated), org switcher, user menu, mobile header
- **Routes** — public marketing + sign-in; protected `/dashboard`, `/customers`, `/calendar`, `/settings`
- **Org roles** — `owner`, `admin`, `member` via Better Auth access control (`lib/auth/permissions.ts`)

## Tech Stack

- **Runtime & tooling** — Bun
- **Framework** — Next.js 16 (App Router, RSC), React 19
- **Language** — TypeScript
- **Auth** — Better Auth (Google OAuth, organization, admin)
- **Database** — PostgreSQL, Drizzle ORM + drizzle-kit
- **Validation** — Zod, React Hook Form + `@hookform/resolvers`
- **Data fetching (client)** — TanStack Query
- **Styling** — Tailwind CSS v4, shadcn/ui (Base Vega + Base UI), tw-animate-css
- **UI** — Lucide icons, next-themes, Sonner, class-variance-authority, clsx + tailwind-merge
- **Fonts** — Geist Sans (sans + heading), Geist Mono (`next/font/google`)
- **Code quality** — ESLint, Prettier

## Layout / folders

- `app/(public)` — marketing and auth pages
- `app/(protected)` — session-gated shell and feature stubs
- `app/api/auth/[...all]` — Better Auth route handler
- `components/layout` — sidebar, org switcher, user menu, site header
- `components/auth` / `components/protected` — sign-in, onboarding, customers, calendar UI
- `lib/auth` — server/client auth, session helpers, permissions
- `lib/calendar` — calendar date helpers, layout and fake events
- `lib/db` — Postgres client and Drizzle schema
- `server/organizations` — org server actions (create, invite accept, active org, slug)
- `server/customers` — customer CRUD (list, create, update, delete)
- `server/anamnesis` — anamnesis template (sections, questions, term) and per-customer sheet
- `drizzle/` — SQL migrations

## Padrões

- always use `bun` to run commands
- always run `bun check` and `bun format` after any implementation
- when unsure about framework/library APIs, check the local docs or Context7 before coding
- all commit messages must follow the `<type>(<domain>): <message>` convention
- keep env vars in sync with `lib/env.ts` and `.env.example`
- prefer server actions under `server/` for mutations; use `requireApiSession` (not redirects) inside them
- every mutation touching events or transactions must call `publishRealtime` after the write commits, next to `tryRecordAuditLog`; without it the change never reaches the other open tabs
- the realtime broadcaster is in-process and assumes a single Node container; a second replica needs an external pub/sub behind `server/realtime/broadcaster.ts`
- `REALTIME_MAX_SUBSCRIBERS` caps open streams per process, not per organization: a busy tenant can push others onto the polling fallback. Fine at current scale; a per-org limit is the fix if that ever bites
- an `event_installments` row is grouped by its `eventId`, or by its `planId` when it has none: exactly one of the two is always set, and nothing in the database enforces it
- `transactions.customerId` is set only for a payment booked straight on a customer; one behind an event reaches its customer through `events.customerId`, so a query over a customer's money has to cover both
- org-scoped UI assumes an active organization; onboarding handles the zero-membership case
- `scripts/seed-demo-data.ts` writes straight to the database and skips both `tryRecordAuditLog` and `publishRealtime`: the publish rule covers mutations arriving through a request, and the broadcaster is in-process, so a publish from a CLI would reach nothing

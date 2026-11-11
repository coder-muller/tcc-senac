# Moment

Moment is a scheduling app in development. It offers a minimalist calendar for managing clients, events, documents, and event history — built for businesses that need simple, practical event organization.

## What's implemented

- **Auth** — Better Auth with Google OAuth, `organization` and `admin` plugins, Drizzle/Postgres adapter
- **Session** — protected routes redirect to `/sign-in`; mutations use `requireApiSession`
- **Onboarding** — users without membership create an organization or accept invitations
- **App shell** — collapsible sidebar (cookie-hydrated), org switcher, user menu, invitation inbox, mobile header
- **Calendar** — week/month views, event CRUD, waiting queue (org setting)
- **Realtime** — event and transaction changes reach every signed-in tab of the organization over SSE; the 30s poll stays as the fallback
- **Customers** — list/search CRUD; detail page with agenda, history, and documents
- **Documents** — private R2 uploads (JPEG, PNG, WebP, HEIC, PDF, up to 50 MB), thumbnails, rename, preview, download
- **Settings** — account (profile, sessions, delete), organization (profile, waiting queue, delete), members and invitations
- **Org roles** — `owner`, `admin`, `member` via Better Auth access control (`lib/auth/permissions.ts`)

`/dashboard` is still a placeholder.

## Tech Stack

- **Runtime & tooling** — Bun
- **Framework** — Next.js 16 (App Router, RSC), React 19
- **Language** — TypeScript
- **Auth** — Better Auth (Google OAuth, organization, admin)
- **Database** — PostgreSQL, Drizzle ORM + drizzle-kit
- **Storage** — Cloudflare R2 (private bucket, signed PUT/GET)
- **Validation** — Zod, React Hook Form + `@hookform/resolvers`
- **Client data** — TanStack Query
- **Styling** — Tailwind CSS v4, shadcn/ui (Base Vega + Base UI), tw-animate-css
- **UI** — Lucide icons, next-themes, Sonner, class-variance-authority, clsx + tailwind-merge
- **Fonts** — Geist Sans (sans + heading), Geist Mono (`next/font/google`)
- **Code quality** — ESLint, Prettier

## Getting Started

1. Install dependencies:

```bash
bun install
```

2. Copy env and fill in values (see `.env.example`):

```bash
cp .env.example .env
```

Required variables:

| Variable               | Purpose                                |
| ---------------------- | -------------------------------------- |
| `DATABASE_URL`         | PostgreSQL connection string           |
| `BETTER_AUTH_SECRET`   | Auth secret (≥ 32 chars)               |
| `BETTER_AUTH_URL`      | App URL (e.g. `http://localhost:3000`) |
| `GITHUB_CLIENT_ID`     | GitHub OAuth client ID (callback: `<BETTER_AUTH_URL>/api/auth/callback/github`) |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth client secret             |
| `GOOGLE_CLIENT_ID`     | Google OAuth client ID                 |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret             |
| `R2_ACCOUNT_ID`        | Cloudflare account ID                  |
| `R2_ACCESS_KEY_ID`     | R2 API token access key                |
| `R2_SECRET_ACCESS_KEY` | R2 API token secret                    |
| `R2_BUCKET`            | Private bucket name                    |

3. Configure the R2 bucket (CORS + `tmp/` lifecycle). See [Cloudflare R2](#cloudflare-r2).

4. Apply migrations:

```bash
bun db:migrate
```

5. Start the dev server:

```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in with Google; if you have no organization yet, you will land on onboarding.

## Cloudflare R2

Documents are private. The browser uploads and downloads through short-lived signed URLs; the bucket itself stays closed to public access.

Object keys:

| Prefix                                               | Purpose                                      |
| ---------------------------------------------------- | -------------------------------------------- |
| `tmp/{organizationId}/{uuid}.{ext}`                  | In-flight uploads (presigned PUT)            |
| `orgs/{organizationId}/customers/{customerId}/{uuid}.{ext}` | Final documents after `completeUpload` |
| `tmp/avatars/{users\|orgs}/{ownerId}/{uuid}.{webp\|jpg}` | In-flight avatar uploads (presigned PUT) |
| `avatars/{users\|orgs}/{ownerId}/{uuid}.{webp\|jpg}`  | User photo / organization logo (not counted in storage quota) |

Avatars are stored as same-origin `/api/avatars/...` paths in `users.image` / `organizations.logo`; that route checks the session and redirects (302) to a presigned GET URL that is stable for a signing window, so browsers can cache it.

### CORS

The app PUTs directly from the browser, so the bucket **must** allow CORS. A bucket created with only the env vars will fail the preflight (`Content-Type` is not allowed).

In the Cloudflare dashboard: **R2 → bucket → Settings → CORS policy**.

Example:

```json
[
  {
    "AllowedOrigins": ["http://localhost:3000"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

Add the production origin to `AllowedOrigins` when you deploy. See [R2 CORS](https://developers.cloudflare.com/r2/buckets/cors/).

### Object lifecycle

Canceled, crashed, or abandoned PUTs leave objects under `tmp/`. R2 does **not** expire those by default (the default lifecycle only aborts incomplete multipart uploads).

Add a lifecycle rule:

- **Prefix:** `tmp/`
- **Action:** expire / delete objects after **1 day**

See [R2 object lifecycles](https://developers.cloudflare.com/r2/buckets/object-lifecycles/).

Final objects under `orgs/` are removed by the app when a document, customer, organization, or account is deleted.

## Scripts

| Command             | Description                              |
| ------------------- | ---------------------------------------- |
| `bun dev`           | Start the development server             |
| `bun build`         | Build for production                     |
| `bun start`         | Start the production server              |
| `bun check`         | Lint, build, typecheck, and format check |
| `bun format`        | Format code with Prettier                |
| `bun db:generate`   | Generate Drizzle migrations from schema  |
| `bun db:migrate`    | Run pending migrations                   |
| `bun db:studio`     | Open Drizzle Studio                      |
| `bun auth:generate` | Regenerate Better Auth Drizzle schema    |

Run `bun check` and `bun format` after any implementation.

## Project structure

```
app/
  (public)/                 # Marketing + /sign-in
  (protected)/              # Session-gated shell (dashboard, calendar, customers, settings)
  api/auth/                 # Better Auth handler
  api/realtime/             # SSE stream of organization changes
components/
  layout/                   # App shell, sidebar, org switcher, user menu
  auth/                     # Sign-in UI
  protected/                # Onboarding, calendar, customers, settings
  ui/                       # shadcn/ui primitives
lib/
  auth/                     # Server/client auth, session, permissions
  calendar/                 # Date helpers, layout, event form
  customers/                # Document helpers, tabs
  db/                       # Drizzle client + schema
  realtime/                 # Stream topics and timings, shared client/server
  storage/                  # R2 client, signed URLs, upload policy
server/
  account/                  # Profile, sessions, account deletion
  customers/                # Customer + history CRUD
  documents/                # Signed upload, list, rename, delete
  events/                   # Event CRUD + waiting queue
  organizations/            # Org, members, invitations, settings
  realtime/                 # In-process broadcaster + publish helper
drizzle/                    # SQL migrations
```

## Adding Components

To add shadcn/ui components:

```bash
bunx shadcn@latest add button
```

Components are placed in `components/ui` and imported as:

```tsx
import { Button } from "@/components/ui/button"
```

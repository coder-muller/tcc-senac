# Moment

Moment is a scheduling app in development. It offers a minimalist calendar for managing clients, events, documents, and event history — built for businesses that need simple, practical event organization.

## What's implemented

- Better Auth with **Google OAuth**, organization, and admin plugins
- Drizzle + PostgreSQL schema/migrations for auth and organizations
- Sign-in, onboarding (create org or accept invitations), and a protected app shell
- Collapsible sidebar (state restored from cookie), org switcher, user menu, and mobile header
- Placeholder routes: `/dashboard`, `/settings`
- Calendar UI at `/calendar`
- Customers CRUD at `/customers`

## Tech Stack

- **Runtime & tooling** — Bun
- **Framework** — Next.js 16 (App Router, RSC), React 19
- **Language** — TypeScript
- **Auth** — Better Auth (Google OAuth, organization, admin)
- **Database** — PostgreSQL, Drizzle ORM + drizzle-kit
- **Validation** — Zod, React Hook Form
- **Client data** — TanStack Query
- **Styling** — Tailwind CSS v4, shadcn/ui (Base Vega + Base UI), tw-animate-css
- **UI** — Lucide icons, next-themes, Sonner, class-variance-authority, clsx + tailwind-merge
- **Fonts** — Inter (sans), Schibsted Grotesk (heading), Geist Mono (`next/font/google`)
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

| Variable               | Purpose                                      |
| ---------------------- | -------------------------------------------- |
| `DATABASE_URL`         | PostgreSQL connection string                 |
| `BETTER_AUTH_SECRET`   | Auth secret (≥ 32 chars)                     |
| `BETTER_AUTH_URL`      | App URL (e.g. `http://localhost:3000`)       |
| `GOOGLE_CLIENT_ID`     | Google OAuth client ID                       |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret                   |

3. Apply migrations:

```bash
bun db:migrate
```

4. Start the dev server:

```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in with Google; if you have no organization yet, you will land on onboarding.

## Scripts

| Command            | Description                                        |
| ------------------ | -------------------------------------------------- |
| `bun dev`          | Start the development server                       |
| `bun build`        | Build for production                               |
| `bun start`        | Start the production server                        |
| `bun check`        | Lint, build, typecheck, and format check           |
| `bun format`       | Format code with Prettier                          |
| `bun db:generate`  | Generate Drizzle migrations from schema            |
| `bun db:migrate`   | Run pending migrations                             |
| `bun db:studio`    | Open Drizzle Studio                                |
| `bun auth:generate`| Regenerate Better Auth Drizzle schema              |

Run `bun check` and `bun format` after any implementation.

## Project structure

```
app/
  (public)/          # Marketing + /sign-in
  (protected)/       # Session-gated shell + feature stubs
  api/auth/          # Better Auth handler
components/
  layout/            # App shell, sidebar, org switcher, user menu
  auth/              # Sign-in UI
  protected/         # Onboarding + org forms
lib/
  auth/              # Server/client auth, session, permissions
  db/                # Drizzle client + schema
server/organizations/# Org server actions
drizzle/             # SQL migrations
```

## Adding Components

To add shadcn/ui components:

```bash
bunx shadcn@latest add button
```

Components are placed in the `components` directory and can be imported as follows:

```tsx
import { Button } from "@/components/ui/button"
```

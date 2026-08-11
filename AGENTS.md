# Moment

## About

Moment is a scheduling app in development. It offers a minimalist calendar for managing clients, events, documents, and event history — built for businesses that need simple, practical event organization.

## Tech Stack

- **Runtime & tooling** — Bun
- **Framework** — Next.js 16 (App Router, RSC), React 19
- **Language** — TypeScript
- **Styling** — Tailwind CSS v4, shadcn/ui (Base Vega + Base UI), tw-animate-css
- **UI** — Lucide icons, next-themes, class-variance-authority, clsx + tailwind-merge
- **Fonts** — Inter (sans), Schibsted Grotesk (heading), Geist Mono (`next/font/google`)
- **Code quality** — ESLint, Prettier

## Padrões

- always use `bun` to run commands
- always run `bun check` and `bun format` after any implementation
- when unsure about framework/library APIs, check the local docs or Context7 before coding
- all commit messages must follow the `<type>(<domain>): <message>` convention


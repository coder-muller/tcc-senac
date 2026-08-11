# Moment

Moment is a scheduling app in development. It offers a minimalist calendar for managing clients, events, documents, and event history — built for businesses that need simple, practical event organization.

## Tech Stack

- **Runtime & tooling** — Bun
- **Framework** — Next.js 16 (App Router, RSC), React 19
- **Language** — TypeScript
- **Styling** — Tailwind CSS v4, shadcn/ui (Base Vega + Base UI), tw-animate-css
- **UI** — Lucide icons, next-themes, class-variance-authority, clsx + tailwind-merge
- **Fonts** — Inter (sans), Schibsted Grotesk (heading), Geist Mono (`next/font/google`)
- **Code quality** — ESLint, Prettier

## Getting Started

Install dependencies and start the dev server:

```bash
bun install
bun dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

| Command       | Description                          |
| ------------- | ------------------------------------ |
| `bun dev`     | Start the development server         |
| `bun build`   | Build for production                 |
| `bun start`   | Start the production server          |
| `bun check`   | Lint, build, typecheck, and format   |
| `bun format`  | Format code with Prettier            |

Run `bun check` and `bun format` after any implementation.

## Adding Components

To add shadcn/ui components:

```bash
bunx shadcn@latest add button
```

Components are placed in the `components` directory and can be imported as follows:

```tsx
import { Button } from "@/components/ui/button";
```

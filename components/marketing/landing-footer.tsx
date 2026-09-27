import Link from "next/link"

import { LogoIcon } from "@/components/ui/logo-icon"
import { ThemeSwitcher } from "@/components/layout/theme-switcher"

import { landingSections } from "./landing-nav"

export function LandingFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-12 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-3">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <LogoIcon className="size-4" />
            <span className="font-heading text-xs font-semibold tracking-[0.2em] uppercase">
              Moment
            </span>
          </Link>
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Um calendário minimalista para quem atende com hora marcada.
          </p>
        </div>

        <div className="flex flex-col gap-8 sm:flex-row sm:gap-16">
          <nav aria-label="Seções" className="flex flex-col gap-2.5">
            {landingSections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
              >
                {section.label}
              </a>
            ))}
          </nav>
          <nav aria-label="Conta" className="flex flex-col gap-2.5">
            <Link
              href="/sign-in"
              className="text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              Entrar
            </Link>
          </nav>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 border-t px-6 py-5">
        <p className="text-xs text-muted-foreground">
          {year} Moment. Todos os direitos reservados.
        </p>
        <ThemeSwitcher />
      </div>
    </footer>
  )
}

"use client"

import Link from "next/link"
import { motion, useReducedMotion } from "motion/react"

import { LogoIcon } from "@/components/ui/logo-icon"
import { ThemeSwitcher } from "@/components/layout/theme-switcher"

import { landingSections, scrollToSection } from "./landing-nav"
import { easeOutStrong } from "./motion"

const WORDMARK = "MOMENT"

export function LandingFooter() {
  const reduce = useReducedMotion()
  const year = new Date().getFullYear()

  return (
    <footer className="relative overflow-hidden border-t">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-6 pt-16 pb-12 sm:grid-cols-2 lg:grid-cols-12 lg:pt-20">
        <div className="flex flex-col gap-4 lg:col-span-6">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <LogoIcon className="size-4" />
            <span className="font-heading text-xs font-semibold tracking-[0.2em] uppercase">
              Moment
            </span>
          </Link>
          <p className="max-w-xs text-sm leading-relaxed text-pretty text-muted-foreground">
            Um calendário minimalista para quem atende com hora marcada.
          </p>
        </div>

        <nav
          aria-label="Seções"
          className="flex flex-col gap-3 lg:col-span-3 lg:col-start-8"
        >
          <p className="text-sm font-medium">Na página</p>
          {landingSections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              onClick={(event) => {
                event.preventDefault()
                scrollToSection(section.id, Boolean(reduce))
              }}
              className="w-fit text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              {section.label}
            </a>
          ))}
        </nav>

        <nav aria-label="Conta" className="flex flex-col gap-3 lg:col-span-2">
          <p className="text-sm font-medium">Conta</p>
          <Link
            href="/sign-in"
            className="w-fit text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
          >
            Entrar
          </Link>
        </nav>
      </div>

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6">
        <p className="text-xs text-muted-foreground">
          {year} Moment. Todos os direitos reservados.
        </p>
        <ThemeSwitcher />
      </div>

      <FooterWordmark />
    </footer>
  )
}

/**
 * The name set as large as the page allows and cut by the bottom edge, so the
 * page ends on the brand rather than on a row of links. The mark stands at
 * cap height beside it; the letters rise into place one after another the
 * first time the footer scrolls in.
 */
function FooterWordmark() {
  const reduce = useReducedMotion()

  return (
    <motion.div
      aria-hidden
      className="mx-auto mt-10 max-w-6xl [mask-image:linear-gradient(to_bottom,black_45%,transparent)] px-6 select-none"
      initial={reduce ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount: 0.4 }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.05 } },
      }}
    >
      <div className="-mb-[0.14em] flex items-baseline justify-between text-[clamp(4rem,16.5vw,13rem)] leading-[0.8] font-semibold tracking-[-0.03em] text-foreground">
        <motion.span
          className="flex"
          variants={rise}
          transition={riseTransition}
        >
          <LogoIcon className="size-[0.72em]" />
        </motion.span>
        <span className="flex">
          {Array.from(WORDMARK).map((letter, index) => (
            <motion.span
              key={index}
              className="inline-block"
              variants={rise}
              transition={riseTransition}
            >
              {letter}
            </motion.span>
          ))}
        </span>
      </div>
    </motion.div>
  )
}

const rise = {
  hidden: { opacity: 0, transform: "translateY(40%)" },
  visible: { opacity: 1, transform: "translateY(0%)" },
}

const riseTransition = { duration: 0.9, ease: easeOutStrong }

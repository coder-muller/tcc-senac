import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { LogoIcon } from "@/components/ui/logo-icon"

export default function Page() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center px-6 py-16">
      <div className="flex w-full max-w-2xl flex-col items-center text-center">
        {/* The name reads as a byline, small and quiet - the headline below is
            what the visitor is here to understand. */}
        <div className="inline-flex animate-in items-center gap-2.5 duration-700 fill-mode-both fade-in motion-reduce:animate-none">
          <LogoIcon className="size-4" />
          <span className="font-heading text-xs font-semibold tracking-[0.2em] uppercase">
            Moment
          </span>
        </div>

        <h1 className="mt-10 animate-in text-5xl leading-[1.05] font-semibold tracking-[-0.04em] text-balance delay-150 duration-700 fill-mode-both fade-in slide-in-from-bottom-3 motion-reduce:animate-none sm:text-6xl md:text-7xl">
          Seu negócio cabe em um calendário.
        </h1>

        <p className="mt-6 max-w-lg animate-in text-lg leading-relaxed text-balance text-muted-foreground delay-300 duration-700 fill-mode-both fade-in slide-in-from-bottom-3 motion-reduce:animate-none">
          Agenda, clientes e finanças, organizados no mesmo lugar.
        </p>

        <div className="mt-10 animate-in delay-500 duration-700 fill-mode-both fade-in slide-in-from-bottom-3 motion-reduce:animate-none">
          <Button
            size="lg"
            className="group h-11 px-6 transition-transform duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
            nativeButton={false}
            render={
              <Link href="/sign-in">
                Começar agora
                <ArrowRightIcon className="transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            }
          />
        </div>
      </div>
    </main>
  )
}

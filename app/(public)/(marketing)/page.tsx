import { Button } from "@/components/ui/button"
import { ArrowRightIcon } from "lucide-react"
import Link from "next/link"
import { LogoIcon } from "@/components/ui/logo-icon"

export default function Page() {
  return (
    <>

      <div className="flex min-h-svh items-center justify-center p-6">
        <div className="flex flex-col items-center justify-center text-center">
          <div className="flex size-20 animate-in items-center justify-center rounded-md bg-primary text-primary-foreground duration-700 fill-mode-both zoom-in-95 fade-in motion-reduce:animate-none md:size-26">
            <LogoIcon className="mx-auto size-10 md:size-16" />
          </div>

          <h1 className="mt-10 animate-in text-5xl font-bold tracking-[-0.02em] delay-200 duration-700 fill-mode-both fade-in slide-in-from-bottom-4 motion-reduce:animate-none md:text-7xl">
            Moment
          </h1>

          <div className="mx-auto mt-8 h-px w-10 animate-in bg-muted-foreground/30 delay-500 duration-500 fill-mode-both fade-in motion-reduce:animate-none" />

          <p className="mx-auto mt-8 max-w-md animate-in text-lg font-light tracking-wide text-muted-foreground delay-500 duration-700 fill-mode-both fade-in slide-in-from-bottom-3 motion-reduce:animate-none md:text-xl">
            Um calendário minimalista para <br /> gerenciar seu negócio.
          </p>

          <div className="mt-10 animate-in delay-700 duration-700 fill-mode-both fade-in slide-in-from-bottom-3 motion-reduce:animate-none">
            <Button
              size="lg"
              className="group h-12 px-8 transition-transform duration-160 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
              nativeButton={false}
              render={
                <Link href="/sign-in">
                  Começar agora
                  <ArrowRightIcon className="transition-transform group-hover:translate-x-1" />
                </Link>
              }
            />
          </div>
        </div>
      </div>
    </>
  )
}

import { ConfirmationDemo } from "./confirmation-demo"
import { HourLine } from "./hour-line"
import { Reveal } from "./reveal"
import { SectionHeading } from "./section-heading"

/** Each beam of the light: where it leans, how strong, how slowly it sways. */
const RAYS = [
  { angle: -28, opacity: 0.35, width: "9rem", duration: 11, delay: -2 },
  { angle: -14, opacity: 0.55, width: "5rem", duration: 8, delay: -5 },
  { angle: -4, opacity: 0.7, width: "12rem", duration: 10, delay: 0 },
  { angle: 7, opacity: 0.5, width: "6rem", duration: 9, delay: -3 },
  { angle: 18, opacity: 0.6, width: "10rem", duration: 12, delay: -7 },
  { angle: 31, opacity: 0.3, width: "7rem", duration: 9.5, delay: -1 },
]

/**
 * The one dark moment on the page. The confirmation is the part a client
 * touches, so it gets a stage of its own: a deep steel band, inset from the
 * edges like a screen, with light falling on the phone from above. The band
 * carries the `dark` theme, so the mocks inside re-tint themselves instead
 * of being drawn twice.
 */
export function ConfirmationSection() {
  return (
    <section id="confirmacoes" className="scroll-mt-24 px-2 py-6 sm:px-4">
      <div className="dark relative isolate overflow-hidden rounded-[2rem] bg-[oklch(0.16_0.014_250)] py-24 text-foreground sm:rounded-[2.75rem] sm:py-32">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-full"
        >
          {/* The source: a soft pool of steel light at the top edge. */}
          <div className="absolute inset-x-0 top-0 h-[28rem] bg-[radial-gradient(ellipse_50%_60%_at_50%_0%,color-mix(in_oklch,var(--brand)_45%,transparent),transparent)]" />
          {RAYS.map((ray) => (
            <span
              key={ray.angle}
              className="absolute top-[-4rem] left-1/2 h-[46rem] light-ray bg-[linear-gradient(to_bottom,color-mix(in_oklch,var(--brand)_70%,white),transparent_85%)] blur-2xl"
              style={
                {
                  width: ray.width,
                  marginLeft: `calc(${ray.width} / -2)`,
                  "--ray-angle": `${ray.angle}deg`,
                  "--ray-opacity": ray.opacity * 0.35,
                  "--ray-duration": `${ray.duration}s`,
                  "--ray-delay": `${ray.delay}s`,
                } as React.CSSProperties
              }
            />
          ))}
          {/* The plate the light lands on: engraver's hatching, fading out
              toward the floor so the bottom of the band stays calm. */}
          <div className="absolute inset-0 hatch [mask-image:linear-gradient(to_bottom,black,transparent_70%)] text-white/[0.035]" />
        </div>

        <div className="mx-auto max-w-6xl px-6">
          <HourLine time="11:30" />
          <SectionHeading title="Quem vem, confirma pelo WhatsApp.">
            Cada horário nasce com um link próprio. Você envia a mensagem
            pronta, o cliente toca em Confirmar presença e a cerca tracejada
            some da sua agenda.
          </SectionHeading>

          <Reveal className="mt-12 lg:mt-16" amount={0.2}>
            <ConfirmationDemo />
          </Reveal>
        </div>
      </div>
    </section>
  )
}

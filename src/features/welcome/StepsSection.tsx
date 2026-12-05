import { Camera, PenLine, Scan, Send, SunMoon, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const STEPS = [
  { key: 'photo', icon: Camera },
  { key: 'place', icon: Scan },
  { key: 'design', icon: PenLine },
  { key: 'preview', icon: SunMoon },
  { key: 'share', icon: Send },
] as const satisfies readonly { key: string; icon: LucideIcon }[];

/** The core flow, laid out along a measuring tape: the sign maker's own tool. */
export function StepsSection() {
  const { t } = useTranslation();

  return (
    <section aria-labelledby="steps-title" className="border-y border-line bg-surface-sunk/60">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="max-w-2xl">
          <p className="font-label text-accent-text">{t('steps.kicker')}</p>
          <h2
            id="steps-title"
            className="mt-3 text-[clamp(2.2rem,4.6vw,3.6rem)] font-display text-balance"
          >
            {t('steps.title')}
          </h2>
        </div>

        <div className="relative mt-12 lg:mt-16">
          {/* Tape-measure ruler behind the step numbers (wide screens only). */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1 hidden h-4 tape lg:block"
          />
          {/* Timeline rail joining the step numbers (small screens only). */}
          <div
            aria-hidden="true"
            className="absolute top-5 bottom-5 left-5 w-0.5 -translate-x-1/2 bg-line-strong/60 lg:hidden"
          />
          <ol className="relative grid gap-y-8 lg:grid-cols-5 lg:gap-x-8">
            {STEPS.map(({ key, icon: Icon }, index) => (
              <li key={key} className="grid grid-cols-[2.5rem_1fr] gap-x-4 lg:block">
                <span className="relative grid size-10 place-items-center rounded-full border-2 border-ink bg-canvas text-lg font-display text-ink">
                  {index + 1}
                </span>
                <div className="pt-1.5 lg:pt-0">
                  <h3 className="flex items-center gap-2 text-xl font-bold [font-stretch:92%] lg:mt-6">
                    <Icon
                      aria-hidden="true"
                      className="size-5 shrink-0 text-accent-text"
                      strokeWidth={2}
                    />
                    {t(`steps.items.${key}.title`)}
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-ink-muted">
                    {t(`steps.items.${key}.body`)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

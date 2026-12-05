import { DoorOpen, Languages, ShieldCheck, WifiOff, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const PRINCIPLES = [
  { key: 'private', icon: ShieldCheck },
  { key: 'noSignup', icon: DoorOpen },
  { key: 'scripts', icon: Languages },
  { key: 'offline', icon: WifiOff },
] as const satisfies readonly { key: string; icon: LucideIcon }[];

/** Language names written in their own script (endonyms). They are never translated. */
const SCRIPT_SAMPLES = [
  { lang: 'kn', name: 'ಕನ್ನಡ' },
  { lang: 'hi', name: 'हिन्दी' },
  { lang: 'en', name: 'English' },
] as const;

export function PrinciplesSection() {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="principles-title"
      className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24"
    >
      <div className="max-w-2xl">
        <p className="font-label text-accent-text">{t('principles.kicker')}</p>
        <h2
          id="principles-title"
          className="mt-3 text-[clamp(2.2rem,4.6vw,3.6rem)] font-display text-balance"
        >
          {t('principles.title')}
        </h2>
      </div>

      <ul className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {PRINCIPLES.map(({ key, icon: Icon }) => (
          <li
            key={key}
            className="group relative flex flex-col rounded-[var(--radius-card)] border border-line bg-surface p-6 shadow-card"
          >
            <span className="grid size-12 place-items-center rounded-2xl bg-surface-sunk text-accent-text transition-transform duration-300 group-hover:-rotate-6">
              <Icon aria-hidden="true" className="size-6" strokeWidth={1.8} />
            </span>
            <h3 className="mt-6 text-xl font-bold [font-stretch:92%]">
              {t(`principles.items.${key}.title`)}
            </h3>
            <p className="mt-2 leading-relaxed text-ink-muted">
              {t(`principles.items.${key}.body`)}
            </p>
            {key === 'scripts' && (
              <p className="mt-auto flex flex-wrap gap-x-3 pt-5 text-lg font-semibold text-peacock">
                {SCRIPT_SAMPLES.map(({ lang, name }) => (
                  // Each language name is tagged so screen readers pronounce it correctly.
                  <span key={lang} lang={lang}>
                    {name}
                  </span>
                ))}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

import { ArrowUpRight, Camera, Lightbulb, Ruler } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { ExternalLink } from '@/components/ExternalLink';
import { Button } from '@/components/ui/button';
import type { Theme } from '@/lib/theme';

import { REPOSITORY_URL } from './links';
import { ShopfrontScene } from './ShopfrontScene';

interface WelcomeHeroProps {
  theme: Theme;
  /** Start the flow: open the "start with a photo" dialog. */
  onStart: () => void;
}

export function WelcomeHero({ theme, onStart }: WelcomeHeroProps) {
  const { t } = useTranslation();
  const isNight = theme === 'night';

  return (
    <section
      aria-labelledby="hero-title"
      className="mx-auto grid max-w-7xl items-center gap-12 px-5 pt-8 pb-16 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:pt-14 lg:pb-24"
    >
      <div className="lg:col-span-6">
        <p className="inline-flex items-center gap-2.5 rounded-full border border-line-strong bg-surface/70 py-1.5 pr-4 pl-2 text-sm text-ink-muted motion-safe:animate-rise">
          <span className="relative flex size-5 items-center justify-center" aria-hidden="true">
            <span className="absolute inset-0 rounded-full bg-peacock/30 motion-safe:animate-ping" />
            <span className="relative size-2.5 rounded-full bg-peacock" />
          </span>
          <span>
            {t('hero.status')}{' '}
            <span className="font-semibold text-ink">{t('hero.statusMilestone')}</span>
          </span>
        </p>

        <p className="mt-8 font-label text-accent-text animation-delay-80 motion-safe:animate-rise">
          {t('hero.eyebrow')}
        </p>

        <h1
          id="hero-title"
          className="mt-4 text-[clamp(3.1rem,7.4vw,6.1rem)] font-display text-balance animation-delay-140 motion-safe:animate-rise"
        >
          <span className="block">{t('hero.titleLead')}</span>
          <span className="relative inline-block text-accent-text">
            {t('hero.titleAccent')}
            <BrushUnderline />
          </span>
        </h1>

        <p className="mt-7 max-w-[34rem] text-lg leading-relaxed text-pretty text-ink-muted animation-delay-200 motion-safe:animate-rise">
          {t('hero.lede')}
        </p>

        <div className="mt-9 animation-delay-260 motion-safe:animate-rise">
          <div className="flex flex-col items-start gap-x-6 gap-y-4 sm:flex-row sm:items-center">
            <Button size="lg" onClick={onStart} className="max-sm:w-full">
              <Camera aria-hidden="true" />
              {t('hero.cta')}
            </Button>
            <ExternalLink
              href={REPOSITORY_URL}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-sm font-semibold underline decoration-line-strong decoration-2 underline-offset-4 transition-colors hover:decoration-accent"
            >
              {t('hero.secondary')}
              <ArrowUpRight aria-hidden="true" className="size-4.5" />
            </ExternalLink>
          </div>
          <p className="mt-5 max-w-[26rem] text-sm leading-snug text-ink-muted">{t('hero.note')}</p>
        </div>
      </div>

      <figure className="relative animation-delay-200 motion-safe:animate-rise lg:col-span-6">
        {/* Taped-photo framing: the scene reads as a customer's photo with SignSight's overlay on it. */}
        <div className="relative rotate-[0.6deg] rounded-[var(--radius-card)] border border-line bg-surface p-2.5 shadow-card sm:p-3">
          <div className="overflow-hidden rounded-[calc(var(--radius-card)-0.5rem)]">
            <ShopfrontScene theme={theme} />
          </div>
          <span
            aria-hidden="true"
            className="absolute -top-3 left-10 h-6 w-20 -rotate-6 rounded-sm bg-marigold/70 mix-blend-multiply night:bg-marigold/40 night:mix-blend-normal"
          />
        </div>
        <figcaption className="mt-5 flex flex-wrap items-center gap-2 text-sm">
          <Chip>
            <Lightbulb aria-hidden="true" />
            {isNight ? t('scene.caption_night') : t('scene.caption_day')}
          </Chip>
          <Chip>
            <Ruler aria-hidden="true" />
            {t('scene.boardSize')}
          </Chip>
          <Chip>{t('scene.material')}</Chip>
        </figcaption>
      </figure>
    </section>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-surface/60 px-3 py-1 text-ink [&_svg]:size-4 [&_svg]:text-accent-text">
      {children}
    </span>
  );
}

/** Hand-painted brush stroke under the accent line of the headline. */
function BrushUnderline() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 18"
      preserveAspectRatio="none"
      className="absolute -bottom-2 left-0 h-[0.16em] w-full text-marigold"
    >
      <path
        d="M3 12c40-6 92-9 150-8 52 1 100 3 144 0-38 4-86 7-142 7C99 11 51 13 3 14Z"
        fill="currentColor"
      />
    </svg>
  );
}

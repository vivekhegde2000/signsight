import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface StatusScreenProps {
  icon: LucideIcon;
  title: string;
  body: string;
  /** Buttons or links that get the user moving again. */
  children?: ReactNode;
  className?: string;
}

/** A calm full-page message: page not found, board missing, something broke. */
export function StatusScreen({ icon: Icon, title, body, children, className }: StatusScreenProps) {
  return (
    <section
      className={cn(
        'mx-auto flex w-full max-w-xl flex-col items-center px-5 py-20 text-center sm:py-28',
        className,
      )}
    >
      <span className="relative grid size-20 -rotate-3 place-items-center rounded-2xl border border-line-strong/50 bg-surface shadow-card">
        <Icon aria-hidden="true" className="size-9 text-accent-text" strokeWidth={1.75} />
        <span
          aria-hidden="true"
          className="absolute -top-2 left-1/2 h-4 w-12 -translate-x-1/2 rotate-6 rounded-sm bg-marigold/70 mix-blend-multiply night:bg-marigold/40 night:mix-blend-normal"
        />
      </span>
      <h1 className="mt-8 text-[clamp(2.2rem,6vw,3.25rem)] font-display text-balance">{title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-pretty text-ink-muted">{body}</p>
      {children && (
        <div className="mt-9 flex flex-col items-stretch gap-3 max-sm:w-full sm:flex-row sm:items-center">
          {children}
        </div>
      )}
    </section>
  );
}

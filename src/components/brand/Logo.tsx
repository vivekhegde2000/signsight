import { useTranslation } from 'react-i18next';

import { cn } from '@/lib/cn';

/**
 * The SignSight mark: a board seen in perspective, with the four corner handles
 * the user drags to place it. It is the product's core gesture, drawn small.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      className={cn('size-8', className)}
    >
      <path d="M4.5 9.2 27.5 6v17.6L4.5 25.4Z" className="fill-accent" />
      <path
        d="M9 14.2 22.6 12.9M9 18.6l9.4-.7"
        className="stroke-accent-ink"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      {[
        [4.5, 9.2],
        [27.5, 6],
        [27.5, 23.6],
        [4.5, 25.4],
      ].map(([cx, cy]) => (
        <circle
          key={`${String(cx)}-${String(cy)}`}
          cx={cx}
          cy={cy}
          r="2.6"
          className="fill-surface stroke-ink"
          strokeWidth="1.6"
        />
      ))}
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="text-[1.65rem] font-display leading-none tracking-[0.01em]">
        {t('app.name')}
      </span>
    </span>
  );
}

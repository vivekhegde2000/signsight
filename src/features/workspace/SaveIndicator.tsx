import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/lib/cn';
import type { SaveStatus } from '@/store/projectEditor';

/**
 * Tells the user their work is safe. Only a failure is announced to screen
 * readers: "saving… saved" after every edit would be noise.
 */
export function SaveIndicator({ status, className }: { status: SaveStatus; className?: string }) {
  const { t } = useTranslation();
  const failed = status === 'error';
  const busy = status === 'pending' || status === 'saving';

  return (
    <p
      role={failed ? 'alert' : undefined}
      data-save-status={status}
      className={cn(
        'flex items-center gap-2 text-sm',
        failed ? 'font-semibold text-accent-text' : 'text-ink-muted',
        className,
      )}
    >
      {failed ? (
        <CircleAlert aria-hidden="true" className="size-4.5 shrink-0" />
      ) : busy ? (
        <LoaderCircle aria-hidden="true" className="size-4.5 shrink-0 motion-safe:animate-spin" />
      ) : (
        <CircleCheck aria-hidden="true" className="size-4.5 shrink-0 text-peacock" />
      )}
      {t(`workspace.save.${status}`)}
    </p>
  );
}

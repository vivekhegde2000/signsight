import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { AVAILABLE_STEPS, FLOW_STEPS } from '@/features/flow/steps';
import { cn } from '@/lib/cn';

/**
 * Where the board is in the flow. Steps that are not built yet are shown, so
 * the user can see what is coming, but marked as coming soon.
 */
export function StepRail() {
  const { t } = useTranslation();
  // The step after the last available one is the next to arrive.
  const nextIndex = FLOW_STEPS.findIndex(({ key }) => !AVAILABLE_STEPS.has(key));

  return (
    <ol aria-label={t('workspace.stepsLabel')} className="flex items-start">
      {FLOW_STEPS.map(({ key }, index) => {
        const done = AVAILABLE_STEPS.has(key);
        return (
          <li
            key={key}
            aria-current={done && index === nextIndex - 1 ? 'step' : undefined}
            className={cn(
              'relative flex flex-1 flex-col items-center gap-2 text-center',
              // Connector from the previous step's circle to this one.
              'before:absolute before:top-[1.125rem] before:right-1/2 before:h-0.5 before:w-full first:before:hidden',
              done ? 'before:bg-peacock' : 'before:bg-line-strong/50',
            )}
          >
            <span
              className={cn(
                'relative z-10 grid size-9 place-items-center rounded-full border-2 text-base font-display',
                done
                  ? 'border-peacock bg-peacock text-canvas'
                  : 'border-line-strong bg-canvas text-ink-muted',
              )}
            >
              {done ? (
                <Check aria-hidden="true" className="size-4.5" strokeWidth={3} />
              ) : (
                <span aria-hidden="true">{index + 1}</span>
              )}
            </span>
            <span className="flex flex-col items-center">
              <span
                className={cn(
                  'text-sm font-bold [font-stretch:92%] sm:text-base',
                  !done && 'text-ink-muted',
                )}
              >
                {t(`steps.items.${key}.title`)}
              </span>
              <span
                className={cn(
                  'text-xs',
                  done && 'font-semibold text-peacock',
                  !done && index === nextIndex && 'text-ink-muted max-sm:sr-only',
                  !done && index !== nextIndex && 'sr-only',
                )}
              >
                {done ? t('workspace.stepDone') : t('workspace.stepSoon')}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

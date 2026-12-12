import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { AVAILABLE_STEPS, FLOW_STEPS } from '@/features/flow/steps';
import { cn } from '@/lib/cn';

type StepState = 'done' | 'current' | 'soon';

/**
 * Where the board is in the flow: steps behind are done, the newest available
 * one is current, and steps not built yet are shown, so the user can see what
 * is coming, but marked as coming soon.
 */
export function StepRail() {
  const { t } = useTranslation();
  const currentIndex = FLOW_STEPS.findLastIndex(({ key }) => AVAILABLE_STEPS.has(key));
  const stateOf = (index: number): StepState =>
    index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'soon';

  return (
    <ol aria-label={t('workspace.stepsLabel')} className="flex items-start">
      {FLOW_STEPS.map(({ key }, index) => {
        const state = stateOf(index);
        return (
          <li
            key={key}
            aria-current={state === 'current' ? 'step' : undefined}
            className={cn(
              'relative flex flex-1 flex-col items-center gap-2 text-center',
              // Connector from the previous step's circle to this one.
              'before:absolute before:top-[1.125rem] before:right-1/2 before:h-0.5 before:w-full first:before:hidden',
              state === 'soon' ? 'before:bg-line-strong/50' : 'before:bg-peacock',
            )}
          >
            <span
              className={cn(
                'relative z-10 grid size-9 place-items-center rounded-full border-2 text-base font-display',
                state === 'done' && 'border-peacock bg-peacock text-canvas',
                state === 'current' &&
                  'border-accent bg-accent text-accent-ink shadow-[0_0_0_4px_var(--canvas),0_0_0_6px_var(--marigold)]',
                state === 'soon' && 'border-line-strong bg-canvas text-ink-muted',
              )}
            >
              {state === 'done' ? (
                <Check aria-hidden="true" className="size-4.5" strokeWidth={3} />
              ) : (
                <span aria-hidden="true">{index + 1}</span>
              )}
            </span>
            <span className="flex flex-col items-center">
              <span
                className={cn(
                  'text-sm font-bold [font-stretch:92%] sm:text-base',
                  state === 'soon' && 'text-ink-muted',
                )}
              >
                {t(`steps.items.${key}.title`)}
              </span>
              <span
                className={cn(
                  'text-xs',
                  state === 'done' && 'font-semibold text-peacock',
                  state === 'current' && 'font-semibold text-accent-text',
                  // Only the next step's "coming soon" is shown, and not on phones.
                  state === 'soon' && index === currentIndex + 1 && 'text-ink-muted max-sm:sr-only',
                  state === 'soon' && index !== currentIndex + 1 && 'sr-only',
                )}
              >
                {t(`workspace.step.${state}`)}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

import { Switch as SwitchPrimitive } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface SwitchProps extends ComponentProps<typeof SwitchPrimitive.Root> {
  /** Optional content drawn inside the thumb, such as an icon. */
  thumb?: ReactNode;
}

export function Switch({ className, thumb, ...props }: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'peer relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full',
        'border border-line-strong bg-surface-sunk transition-colors duration-300',
        'data-[state=checked]:border-accent data-[state=checked]:bg-accent/25',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          'pointer-events-none grid size-6 place-items-center rounded-full bg-surface text-ink',
          'shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-transform duration-300 ease-(--ease-out-quint)',
          'translate-x-[3px] data-[state=checked]:translate-x-[27px]',
          'data-[state=checked]:bg-accent data-[state=checked]:text-accent-ink',
          '[&_svg]:size-3.5',
        )}
      >
        {thumb}
      </SwitchPrimitive.Thumb>
    </SwitchPrimitive.Root>
  );
}

import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-12 w-full rounded-xl border border-line-strong bg-canvas px-4 text-base text-ink',
        'transition-[border-color,box-shadow] placeholder:text-ink-muted/70',
        'hover:border-ink aria-invalid:border-accent-text',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

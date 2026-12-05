import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

export const buttonVariants = cva(
  [
    'relative inline-flex shrink-0 items-center justify-center gap-2 font-semibold whitespace-nowrap select-none',
    'rounded-full transition-[transform,background-color,box-shadow,color] duration-200 ease-out',
    'active:translate-y-px disabled:pointer-events-none disabled:opacity-50',
    '[&_svg]:pointer-events-none [&_svg]:size-[1.15em] [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        /* Painted-sign button: solid fill with a hard offset shadow, like a raised board. */
        primary: [
          'bg-accent text-accent-ink',
          'shadow-[0_3px_0_0_var(--ink)] hover:-translate-y-px hover:shadow-[0_4px_0_0_var(--ink)]',
          'active:shadow-[0_1px_0_0_var(--ink)]',
        ],
        outline: [
          'border border-line-strong bg-transparent text-ink',
          'hover:border-ink hover:bg-surface',
        ],
        ghost: 'bg-transparent text-ink hover:bg-surface-sunk',
      },
      size: {
        sm: 'h-9 px-3.5 text-sm',
        md: 'h-11 px-5 text-base',
        lg: 'h-13 px-7 text-[1.0625rem]',
        icon: 'size-11',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  /** Render the child element (for example a link) with button styling. */
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Component = asChild ? Slot.Root : 'button';
  return (
    <Component
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

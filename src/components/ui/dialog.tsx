import { X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

import { useReturnFocus } from './useReturnFocus';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

/** Shared look for modal surfaces: a bottom sheet on phones, a centred card on larger screens. */
export const modalOverlayClass = cn(
  'fixed inset-0 z-40 bg-[#14100c]/55 night:bg-black/70',
  'data-[state=closed]:animate-overlay-out data-[state=open]:animate-overlay-in',
);

export const modalContentClass = cn(
  'fixed z-50 flex max-h-[92dvh] w-full flex-col overflow-y-auto bg-surface text-ink shadow-card outline-none',
  'inset-x-0 bottom-0 rounded-t-[1.75rem] border-t border-line p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]',
  'data-[state=closed]:animate-sheet-out data-[state=open]:animate-sheet-in',
  'sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2',
  'sm:rounded-[var(--radius-card)] sm:border sm:p-8',
  'sm:data-[state=closed]:animate-pop-out sm:data-[state=open]:animate-pop-in',
);

interface DialogContentProps extends ComponentProps<typeof DialogPrimitive.Content> {
  /** Accessible name of the close button. */
  closeLabel: string;
  /** Hide the close button, for example while a task that cannot be cancelled runs. */
  hideClose?: boolean;
}

export function DialogContent({
  className,
  children,
  closeLabel,
  hideClose = false,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: DialogContentProps) {
  const returnFocus = useReturnFocus();

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={modalOverlayClass} />
      <DialogPrimitive.Content
        className={cn(modalContentClass, className)}
        {...props}
        onOpenAutoFocus={(event) => {
          returnFocus.onOpenAutoFocus(event);
          onOpenAutoFocus?.(event);
        }}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event);
          returnFocus.onCloseAutoFocus(event);
        }}
      >
        {/* Grab handle: a visual cue that this is a sheet on phones. */}
        <span
          aria-hidden="true"
          className="mx-auto -mt-2 mb-4 h-1.5 w-12 shrink-0 rounded-full bg-line-strong/50 sm:hidden"
        />
        {children}
        {!hideClose && (
          <DialogPrimitive.Close
            aria-label={closeLabel}
            className="absolute top-4 right-4 grid size-11 place-items-center rounded-full text-ink-muted transition-colors hover:bg-surface-sunk hover:text-ink"
          >
            <X aria-hidden="true" className="size-5" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-2 pr-10', className)} {...props} />;
}

export function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end', className)}
      {...props}
    />
  );
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn('text-[2rem] font-display text-balance', className)}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn('leading-relaxed text-pretty text-ink-muted', className)}
      {...props}
    />
  );
}

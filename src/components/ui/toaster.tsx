import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { Toast as ToastPrimitive } from 'radix-ui';
import { useTranslation } from 'react-i18next';

import { cn } from '@/lib/cn';
import { useToasts, type ToastTone } from '@/store/toasts';

const ICONS = { info: Info, success: CircleCheck, error: CircleAlert } as const;

const TONE_CLASS: Record<ToastTone, string> = {
  info: '[&_[data-icon]]:text-peacock',
  success: '[&_[data-icon]]:text-peacock',
  error: '[&_[data-icon]]:text-accent-text',
};

/** Renders the toast queue. Mounted once in the app layout. */
export function Toaster() {
  const { t } = useTranslation();
  const toasts = useToasts((state) => state.toasts);
  const dismiss = useToasts((state) => state.dismiss);

  return (
    <ToastPrimitive.Provider label={t('a11y.notifications')} duration={5000} swipeDirection="down">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.tone];
        return (
          <ToastPrimitive.Root
            key={toast.id}
            // Errors interrupt screen readers; confirmations wait their turn.
            type={toast.tone === 'error' ? 'foreground' : 'background'}
            duration={toast.tone === 'error' ? 8000 : 5000}
            onOpenChange={(open) => {
              if (!open) dismiss(toast.id);
            }}
            className={cn(
              'flex items-center gap-3 rounded-2xl bg-ink py-2 pr-2 pl-4 text-canvas shadow-card',
              'data-[state=closed]:animate-overlay-out data-[state=open]:animate-toast-in',
              'data-[swipe=end]:animate-overlay-out data-[swipe=move]:translate-y-(--radix-toast-swipe-move-y)',
              TONE_CLASS[toast.tone],
            )}
          >
            <span
              data-icon
              className="grid size-7 shrink-0 place-items-center rounded-full bg-canvas"
            >
              <Icon aria-hidden="true" className="size-4.5" />
            </span>
            <ToastPrimitive.Description className="flex-1 py-1.5 text-[0.9375rem] leading-snug font-medium">
              {toast.message}
            </ToastPrimitive.Description>
            <ToastPrimitive.Close
              aria-label={t('common.dismiss')}
              className="grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-canvas/15"
            >
              <X aria-hidden="true" className="size-4" />
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        );
      })}
      <ToastPrimitive.Viewport className="fixed inset-x-0 bottom-0 z-[60] m-0 flex list-none flex-col items-center gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] outline-none sm:items-end sm:p-6 [&>li]:w-full [&>li]:max-w-sm" />
    </ToastPrimitive.Provider>
  );
}

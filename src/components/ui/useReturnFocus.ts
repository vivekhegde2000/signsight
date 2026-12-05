import { useCallback, useRef } from 'react';

/**
 * Return focus to whatever opened a modal when it closes.
 *
 * Radix restores focus only to a `Trigger` element. Our modals are opened from
 * state (a button elsewhere, a menu item), so without this, closing one would
 * drop focus on <body> and keyboard users would start again from the top.
 *
 * Spread the two handlers on the Radix `Content`. A caller that has already
 * handled the close (`event.preventDefault()`) keeps control.
 */
export function useReturnFocus() {
  const opener = useRef<HTMLElement | null>(null);

  const onOpenAutoFocus = useCallback((event: Event) => {
    const active = document.activeElement;
    const content = event.currentTarget;
    // Runs before focus moves into the modal. If it runs again while focus is
    // already inside (React StrictMode), keep the opener found the first time.
    if (!(active instanceof HTMLElement) || active === document.body) return;
    if (content instanceof Node && content.contains(active)) return;
    opener.current = active;
  }, []);

  const onCloseAutoFocus = useCallback((event: Event) => {
    const target = opener.current;
    opener.current = null;
    if (event.defaultPrevented || !target?.isConnected) return;
    event.preventDefault();
    target.focus();
  }, []);

  return { onOpenAutoFocus, onCloseAutoFocus };
}

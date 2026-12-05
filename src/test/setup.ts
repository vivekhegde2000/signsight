// An in-memory IndexedDB. Must load before Dexie.
import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import '@/i18n';

import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// jsdom does not implement matchMedia. Default to a light, motion-friendly environment.
if (typeof window.matchMedia !== 'function') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    })),
  });
}

/** Add a browser API that jsdom leaves out. Real implementations are never replaced. */
function defineIfMissing(target: object, name: string, value: unknown): void {
  if (name in target) return;
  Object.defineProperty(target, name, { configurable: true, writable: true, value });
}

const noop = (): void => undefined;

// Radix UI (menus, dialogs) relies on these.
defineIfMissing(
  globalThis,
  'ResizeObserver',
  class ResizeObserverStub {
    observe = noop;
    unobserve = noop;
    disconnect = noop;
  },
);
defineIfMissing(Element.prototype, 'scrollIntoView', noop);
defineIfMissing(Element.prototype, 'hasPointerCapture', () => false);
defineIfMissing(Element.prototype, 'setPointerCapture', noop);
defineIfMissing(Element.prototype, 'releasePointerCapture', noop);

// Images from storage get a placeholder address.
defineIfMissing(URL, 'createObjectURL', () => 'blob:signsight-test');
defineIfMissing(URL, 'revokeObjectURL', noop);

// jsdom defines scrollTo only to log "not implemented"; the router calls it on navigation.
window.scrollTo = noop;

afterEach(() => {
  cleanup();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { oppositeTheme, resolveTheme, THEME_COLOR, type Theme } from '@/lib/theme';
import { usePreferencesStore } from '@/store/preferences';

const DARK_QUERY = '(prefers-color-scheme: dark)';
const TRANSITION_CLASS = 'theme-transition';
const TRANSITION_MS = 500;

function systemPrefersDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches;
}

function subscribeToSystemTheme(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => undefined;
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener('change', onChange);
  return () => {
    query.removeEventListener('change', onChange);
  };
}

let transitionTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Apply a theme to <html> and the browser chrome colour.
 * With `animate`, colours cross-fade briefly; otherwise the change is instant
 * (used on first paint so nothing animates while loading).
 */
export function applyTheme(theme: Theme, { animate = false }: { animate?: boolean } = {}): void {
  const root = document.documentElement;
  if (root.dataset.theme === theme) return;

  if (animate) {
    root.classList.add(TRANSITION_CLASS);
    clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => {
      root.classList.remove(TRANSITION_CLASS);
    }, TRANSITION_MS);
  }

  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
}

/** Apply the saved or system theme before React renders, so the first paint is correct. */
export function applyInitialTheme(): void {
  applyTheme(resolveTheme(usePreferencesStore.getState().theme, systemPrefersDark()));
}

/** Current theme plus a toggle. Keeps <html data-theme> in sync, including system changes. */
export function useTheme(): {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
} {
  const preference = usePreferencesStore((state) => state.theme);
  const setPreference = usePreferencesStore((state) => state.setTheme);
  const prefersDark = useSyncExternalStore(subscribeToSystemTheme, systemPrefersDark, () => false);
  const theme = resolveTheme(preference, prefersDark);

  useEffect(() => {
    applyTheme(theme, { animate: true });
  }, [theme]);

  const setTheme = useCallback(
    (next: Theme) => {
      setPreference(next);
    },
    [setPreference],
  );

  const toggleTheme = useCallback(() => {
    setPreference(oppositeTheme(theme));
  }, [setPreference, theme]);

  return { theme, setTheme, toggleTheme };
}

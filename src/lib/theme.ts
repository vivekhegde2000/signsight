/**
 * Theme rules, kept free of React and the DOM so they can be unit tested.
 *
 * "day" and "night" mirror the product's own day/night preview: the whole
 * interface switches with it.
 */

export const THEMES = ['day', 'night'] as const;

export type Theme = (typeof THEMES)[number];

/** `null` means "follow the operating system". */
export type ThemePreference = Theme | null;

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value);
}

/** The theme to show, given the user's saved choice and the system setting. */
export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): Theme {
  if (preference !== null) return preference;
  return systemPrefersDark ? 'night' : 'day';
}

export function oppositeTheme(theme: Theme): Theme {
  return theme === 'day' ? 'night' : 'day';
}

/** Browser UI colour (address bar on mobile) for each theme. Keep in sync with --canvas. */
export const THEME_COLOR: Readonly<Record<Theme, string>> = {
  day: '#f5efe3',
  night: '#0e1020',
};

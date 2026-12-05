import { describe, expect, it } from 'vitest';

import { isTheme, oppositeTheme, resolveTheme, THEME_COLOR, THEMES } from './theme';

describe('isTheme', () => {
  it.each(THEMES)('accepts %s', (theme) => {
    expect(isTheme(theme)).toBe(true);
  });

  it.each([null, undefined, '', 'dark', 'DAY', 1, {}])('rejects %j', (value) => {
    expect(isTheme(value)).toBe(false);
  });
});

describe('resolveTheme', () => {
  it('follows the system when there is no saved preference', () => {
    expect(resolveTheme(null, false)).toBe('day');
    expect(resolveTheme(null, true)).toBe('night');
  });

  it('prefers the saved choice over the system setting', () => {
    expect(resolveTheme('day', true)).toBe('day');
    expect(resolveTheme('night', false)).toBe('night');
  });
});

describe('oppositeTheme', () => {
  it('toggles between day and night', () => {
    expect(oppositeTheme('day')).toBe('night');
    expect(oppositeTheme('night')).toBe('day');
  });
});

describe('THEME_COLOR', () => {
  it('defines a valid hex colour for every theme', () => {
    for (const theme of THEMES) {
      expect(THEME_COLOR[theme]).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

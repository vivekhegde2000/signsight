import { beforeEach, describe, expect, it } from 'vitest';

import { usePreferencesStore } from './preferences';

const STORAGE_KEY = 'signsight:preferences';

describe('preferences store', () => {
  beforeEach(() => {
    usePreferencesStore.setState({ theme: null });
  });

  it('follows the system theme by default', () => {
    expect(usePreferencesStore.getState().theme).toBeNull();
  });

  it('persists the chosen theme to localStorage', () => {
    usePreferencesStore.getState().setTheme('night');

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as {
      state: { theme: string };
      version: number;
    };
    expect(saved.state.theme).toBe('night');
    expect(saved.version).toBe(1);
  });

  it('restores a valid saved theme', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: { theme: 'night' }, version: 1 }));

    await usePreferencesStore.persist.rehydrate();

    expect(usePreferencesStore.getState().theme).toBe('night');
  });

  it('ignores corrupted or unknown saved values', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: { theme: 'purple' }, version: 1 }));

    await usePreferencesStore.persist.rehydrate();

    expect(usePreferencesStore.getState().theme).toBeNull();
  });
});

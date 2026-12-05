import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { isTheme, type ThemePreference } from '@/lib/theme';

interface PreferencesState {
  /** Saved theme choice; `null` follows the operating system. */
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
}

/**
 * Small UI preferences that must be available synchronously before the first
 * paint (so the page never flashes the wrong theme). Stored in localStorage.
 * Larger settings live in IndexedDB (see docs/ARCHITECTURE.md#storage-dexie--indexeddb).
 */
export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: null,
      setTheme: (theme) => {
        set({ theme });
      },
    }),
    {
      name: 'signsight:preferences',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ theme }) => ({ theme }),
      // Never trust stored data blindly: drop anything that is not a known value.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<Pick<PreferencesState, 'theme'>>;
        return { ...current, theme: isTheme(saved.theme) ? saved.theme : null };
      },
    },
  ),
);

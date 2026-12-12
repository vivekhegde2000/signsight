import { db as defaultDb, type SignSightDatabase } from './db';

/** Keys of the `settings` table, in one place so they never collide. */
export const SETTING_KEYS = {
  /** The unit last used for a board's real size. */
  lengthUnit: 'units.length',
  /** Outcome of the request for persistent storage (written by `storage.ts`). */
  storagePersistence: 'storage.persistence',
} as const;

export type SettingKey = (typeof SETTING_KEYS)[keyof typeof SETTING_KEYS];

interface SettingsRepositoryOptions {
  db?: SignSightDatabase;
  now?: () => number;
}

/**
 * Small preferences kept on the device (units, last material…). Values are
 * checked on the way out: stored data may come from an older version, so a
 * value that fails `isValid` reads as "not set".
 */
export function createSettingsRepository({
  db = defaultDb,
  now = Date.now,
}: SettingsRepositoryOptions = {}) {
  return {
    async get<T>(key: SettingKey, isValid: (value: unknown) => value is T): Promise<T | undefined> {
      const record = await db.settings.get(key);
      return record !== undefined && isValid(record.value) ? record.value : undefined;
    },

    async put(key: SettingKey, value: unknown): Promise<void> {
      await db.settings.put({ key, value, updatedAt: now() });
    },
  };
}

export type SettingsRepository = ReturnType<typeof createSettingsRepository>;

export const settingsRepository = createSettingsRepository();

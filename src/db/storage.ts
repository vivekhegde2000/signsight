import { db as defaultDb, type SignSightDatabase } from './db';
import { SETTING_KEYS } from './settings';

export type PersistenceResult = 'granted' | 'denied' | 'unsupported';

const PERSISTENCE_SETTING_KEY = SETTING_KEYS.storagePersistence;

/**
 * The part of `navigator.storage` used here. Every member is optional: older
 * browsers lack some of them, and the DOM types wrongly promise them all.
 */
export type PersistableStorage = Partial<Pick<StorageManager, 'persist' | 'persisted'>>;

function browserStorage(): PersistableStorage | undefined {
  const scope = globalThis as { navigator?: { storage?: PersistableStorage } };
  return scope.navigator?.storage;
}

/**
 * Ask the browser to keep our data even when the device runs low on space
 * (D-009). Browsers decide on their own signals (installed app, usage), so a
 * refusal is normal and not an error. Safe to call repeatedly.
 */
export async function requestPersistentStorage(
  db: SignSightDatabase = defaultDb,
  storage: PersistableStorage | undefined = browserStorage(),
): Promise<PersistenceResult> {
  let result: PersistenceResult = 'unsupported';

  if (storage?.persist) {
    try {
      const already = (await storage.persisted?.()) ?? false;
      result = already || (await storage.persist()) ? 'granted' : 'denied';
    } catch {
      result = 'denied';
    }
  }

  try {
    await db.settings.put({ key: PERSISTENCE_SETTING_KEY, value: result, updatedAt: Date.now() });
  } catch {
    // Recording the outcome is best-effort; it must never block saving a project.
  }
  return result;
}

/** True when a storage write failed because the device or browser quota is full. */
export function isQuotaExceededError(error: unknown): boolean {
  let current: unknown = error;
  // Dexie wraps the browser error; walk the chain (bounded, in case of cycles).
  for (let depth = 0; depth < 5 && current instanceof Error; depth += 1) {
    if (current.name === 'QuotaExceededError') return true;
    current = (current as Error & { inner?: unknown }).inner ?? current.cause;
  }
  return false;
}

/** Dexie and browser error names that mean "IndexedDB cannot be used here". */
const STORAGE_UNAVAILABLE_ERROR_NAMES: ReadonlySet<string> = new Set([
  'OpenFailedError',
  'MissingAPIError',
  'DatabaseClosedError',
  'InvalidStateError',
  'SecurityError',
  'VersionError',
]);

/**
 * True when the database could not be opened at all, as in some private
 * browsing modes or when storage is disabled by policy.
 */
export function isStorageUnavailableError(error: unknown): boolean {
  return error instanceof Error && STORAGE_UNAVAILABLE_ERROR_NAMES.has(error.name);
}

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SignSightDatabase } from './db';
import {
  isQuotaExceededError,
  isStorageUnavailableError,
  requestPersistentStorage,
} from './storage';

let database: SignSightDatabase;
let databaseCount = 0;

beforeEach(() => {
  databaseCount += 1;
  database = new SignSightDatabase(`signsight-storage-test-${String(databaseCount)}`);
});

afterEach(async () => {
  await database.delete();
});

function named(name: string, extra: object = {}): Error {
  return Object.assign(new Error(name), { name }, extra);
}

describe('requestPersistentStorage', () => {
  it('reports "granted" without asking again when storage is already persistent', async () => {
    const storage = { persisted: vi.fn(() => Promise.resolve(true)), persist: vi.fn() };

    expect(await requestPersistentStorage(database, storage)).toBe('granted');
    expect(storage.persist).not.toHaveBeenCalled();
  });

  it('asks the browser and reports its answer', async () => {
    const yes = {
      persisted: () => Promise.resolve(false),
      persist: () => Promise.resolve(true),
    };
    const no = {
      persisted: () => Promise.resolve(false),
      persist: () => Promise.resolve(false),
    };

    expect(await requestPersistentStorage(database, yes)).toBe('granted');
    expect(await requestPersistentStorage(database, no)).toBe('denied');
  });

  it('reports "unsupported" where the API is missing', async () => {
    expect(await requestPersistentStorage(database, undefined)).toBe('unsupported');
  });

  it('treats a browser error as a refusal instead of failing', async () => {
    const broken = {
      persisted: () => Promise.reject(new Error('blocked by policy')),
      persist: () => Promise.resolve(true),
    };

    expect(await requestPersistentStorage(database, broken)).toBe('denied');
  });

  it('records the outcome in settings', async () => {
    const storage = {
      persisted: () => Promise.resolve(false),
      persist: () => Promise.resolve(false),
    };

    await requestPersistentStorage(database, storage);

    expect(await database.settings.get('storage.persistence')).toMatchObject({ value: 'denied' });
  });

  it('still answers when the outcome cannot be recorded', async () => {
    database.close();
    vi.spyOn(database.settings, 'put').mockRejectedValue(new Error('closed'));
    const storage = {
      persisted: () => Promise.resolve(true),
      persist: () => Promise.resolve(true),
    };

    expect(await requestPersistentStorage(database, storage)).toBe('granted');
  });
});

describe('isQuotaExceededError', () => {
  it('recognises the browser error', () => {
    expect(isQuotaExceededError(named('QuotaExceededError'))).toBe(true);
  });

  it('recognises it when wrapped by Dexie or as a cause', () => {
    expect(isQuotaExceededError(named('AbortError', { inner: named('QuotaExceededError') }))).toBe(
      true,
    );
    expect(
      isQuotaExceededError(new Error('save failed', { cause: named('QuotaExceededError') })),
    ).toBe(true);
  });

  it('rejects everything else', () => {
    expect(isQuotaExceededError(named('AbortError'))).toBe(false);
    expect(isQuotaExceededError('QuotaExceededError')).toBe(false);
    expect(isQuotaExceededError(null)).toBe(false);
  });

  it('stops on a circular chain', () => {
    const loop = named('AbortError') as Error & { inner?: unknown };
    loop.inner = loop;
    expect(isQuotaExceededError(loop)).toBe(false);
  });
});

describe('isStorageUnavailableError', () => {
  it('recognises errors that mean the database cannot be opened', () => {
    expect(isStorageUnavailableError(named('OpenFailedError'))).toBe(true);
    expect(isStorageUnavailableError(named('MissingAPIError'))).toBe(true);
    expect(isStorageUnavailableError(named('SecurityError'))).toBe(true);
  });

  it('rejects ordinary errors', () => {
    expect(isStorageUnavailableError(new TypeError('x is not a function'))).toBe(false);
    expect(isStorageUnavailableError(undefined)).toBe(false);
  });
});

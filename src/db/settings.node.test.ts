import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { isLengthUnit } from '@/lib/units/length';

import { SignSightDatabase } from './db';
import { createSettingsRepository, SETTING_KEYS, type SettingsRepository } from './settings';

let database: SignSightDatabase;
let settings: SettingsRepository;
let databaseCount = 0;

beforeEach(() => {
  databaseCount += 1;
  database = new SignSightDatabase(`signsight-settings-test-${String(databaseCount)}`);
  settings = createSettingsRepository({ db: database, now: () => 42 });
});

afterEach(async () => {
  await database.delete();
});

describe('settings repository', () => {
  it('reads nothing for a setting never written', async () => {
    expect(await settings.get(SETTING_KEYS.lengthUnit, isLengthUnit)).toBeUndefined();
  });

  it('stores a value with the time it was written', async () => {
    await settings.put(SETTING_KEYS.lengthUnit, 'cm');

    expect(await settings.get(SETTING_KEYS.lengthUnit, isLengthUnit)).toBe('cm');
    expect(await database.settings.get(SETTING_KEYS.lengthUnit)).toEqual({
      key: 'units.length',
      value: 'cm',
      updatedAt: 42,
    });
  });

  it('replaces an earlier value', async () => {
    await settings.put(SETTING_KEYS.lengthUnit, 'cm');
    await settings.put(SETTING_KEYS.lengthUnit, 'in');
    expect(await settings.get(SETTING_KEYS.lengthUnit, isLengthUnit)).toBe('in');
  });

  it('ignores a stored value that is not valid', async () => {
    await database.settings.put({ key: SETTING_KEYS.lengthUnit, value: 'yards', updatedAt: 1 });
    expect(await settings.get(SETTING_KEYS.lengthUnit, isLengthUnit)).toBeUndefined();
  });
});

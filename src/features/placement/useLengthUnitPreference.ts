import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';

import { SETTING_KEYS, settingsRepository } from '@/db/settings';
import { DEFAULT_LENGTH_UNIT, isLengthUnit, type LengthUnit } from '@/lib/units/length';

/**
 * The unit the user last chose for a board size, remembered on the device so
 * a sign maker who works in centimetres is not asked again on every board.
 */
export function useLengthUnitPreference(): [LengthUnit, (unit: LengthUnit) => void] {
  const stored = useLiveQuery(() => settingsRepository.get(SETTING_KEYS.lengthUnit, isLengthUnit));

  const save = useCallback((unit: LengthUnit) => {
    settingsRepository.put(SETTING_KEYS.lengthUnit, unit).catch((error: unknown) => {
      // A preference is a convenience; failing to store it must not interrupt the user.
      console.warn('SignSight: could not remember the length unit', error);
    });
  }, []);

  return [stored ?? DEFAULT_LENGTH_UNIT, save];
}

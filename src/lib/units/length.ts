/**
 * Lengths for real board sizes (P1-03): units, conversion, parsing what the
 * user typed, and display.
 */

/** Feet first: it is how the Indian sign trade measures boards. */
export const LENGTH_UNITS = ['ft', 'in', 'cm', 'mm'] as const;
export type LengthUnit = (typeof LENGTH_UNITS)[number];

export const DEFAULT_LENGTH_UNIT: LengthUnit = 'ft';

const MILLIMETRES_PER_UNIT: Readonly<Record<LengthUnit, number>> = {
  ft: 304.8,
  in: 25.4,
  cm: 10,
  mm: 1,
};

/** Unit identifiers understood by `Intl.NumberFormat`. */
const INTL_UNIT: Readonly<Record<LengthUnit, string>> = {
  ft: 'foot',
  in: 'inch',
  cm: 'centimeter',
  mm: 'millimeter',
};

export function isLengthUnit(value: unknown): value is LengthUnit {
  return typeof value === 'string' && (LENGTH_UNITS as readonly string[]).includes(value);
}

export function toMillimetres(value: number, unit: LengthUnit): number {
  return value * MILLIMETRES_PER_UNIT[unit];
}

export function convertLength(value: number, from: LengthUnit, to: LengthUnit): number {
  return from === to ? value : (value * MILLIMETRES_PER_UNIT[from]) / MILLIMETRES_PER_UNIT[to];
}

/** Imperial units are measured in square feet, metric ones in square metres. */
export function isImperial(unit: LengthUnit): boolean {
  return unit === 'ft' || unit === 'in';
}

const DECIMAL_DIGIT = /\p{Nd}/u;

/**
 * The value of a decimal digit in any script (०–९, ೦–೯, 0–9…). Unicode keeps
 * every script's digits as one run of ten code points from 0 to 9, so the
 * distance to the start of the run is the digit.
 */
function digitValue(character: string): number {
  let codePoint = character.codePointAt(0) ?? 0;
  let offset = 0;
  while (offset < 60 && DECIMAL_DIGIT.test(String.fromCodePoint(codePoint - 1))) {
    codePoint -= 1;
    offset += 1;
  }
  return offset % 10;
}

/**
 * Read a positive decimal number as typed on a phone: "8", "2.5", "2,5",
 * ".75", "८", "೨.೫". Digits from any script are accepted, because Indian
 * keyboards often type their own. Thousands separators, signs, exponents and
 * fractions are not. Returns `null` for anything else, including empty input.
 */
export function parseDecimal(raw: string): number | null {
  let normalized = '';
  let separators = 0;

  for (const character of raw.trim()) {
    if (character === '.' || character === ',') {
      separators += 1;
      normalized += '.';
    } else if (DECIMAL_DIGIT.test(character)) {
      normalized += String(digitValue(character));
    } else {
      return null;
    }
  }

  if (separators > 1 || normalized.replace('.', '') === '') return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

/** A length for an input field: plain digits, no grouping, at most 3 decimals ("2.5", "1200"). */
export function lengthToInputValue(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

/** "8 ft", "2.5 in", "120 cm", in the reader's language. */
export function formatLength(value: number, unit: LengthUnit, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: INTL_UNIT[unit],
    unitDisplay: 'short',
    maximumFractionDigits: 2,
  }).format(value);
}

/** A plain number for use next to a unit written elsewhere ("8", "2.5"). */
export function formatNumber(value: number, locale: string, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits }).format(value);
}

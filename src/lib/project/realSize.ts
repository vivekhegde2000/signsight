/**
 * The board's real size (P1-03): reading what the user typed, the rules it
 * must meet, and what follows from it (shape and area).
 */
import { isImperial, parseDecimal, toMillimetres, type LengthUnit } from '@/lib/units/length';

import { MAX_BOARD_ASPECT, MIN_BOARD_ASPECT, type RealSize } from './model';

/** No side shorter than 1 cm: smaller is a typing mistake (or the wrong unit). */
export const MIN_BOARD_SIDE_MM = 10;

/** No side longer than 100 m. */
export const MAX_BOARD_SIDE_MM = 100_000;

export interface RealSizeInput {
  width: string;
  height: string;
  unit: LengthUnit;
}

export type RealSizeError =
  /** One side filled in, the other empty. */
  | 'incomplete'
  /** Not a number, or zero. */
  | 'not-a-number'
  | 'too-small'
  | 'too-large'
  /** One side more than {@link MAX_BOARD_ASPECT} times the other. */
  | 'too-thin';

export type RealSizeField = 'width' | 'height';

export type RealSizeResult =
  | { status: 'empty' }
  | { status: 'valid'; size: RealSize }
  | { status: 'invalid'; error: RealSizeError; fields: readonly RealSizeField[] };

const BOTH: readonly RealSizeField[] = ['width', 'height'];

/**
 * Check a size typed into the form. Both fields empty means "no size" (the
 * shape then comes from the marked corners); otherwise both must be sensible
 * numbers. `fields` says which inputs to mark as wrong.
 */
export function parseRealSize(input: RealSizeInput): RealSizeResult {
  const widthText = input.width.trim();
  const heightText = input.height.trim();

  if (widthText === '' && heightText === '') return { status: 'empty' };
  if (widthText === '' || heightText === '') {
    return {
      status: 'invalid',
      error: 'incomplete',
      fields: [widthText === '' ? 'width' : 'height'],
    };
  }

  const width = parseDecimal(widthText);
  const height = parseDecimal(heightText);
  const notNumbers = BOTH.filter((field) => {
    const value = field === 'width' ? width : height;
    return value === null || value <= 0;
  });
  if (width === null || height === null || notNumbers.length > 0) {
    return { status: 'invalid', error: 'not-a-number', fields: notNumbers };
  }

  const millimetres = {
    width: toMillimetres(width, input.unit),
    height: toMillimetres(height, input.unit),
  };
  const tooSmall = BOTH.filter((field) => millimetres[field] < MIN_BOARD_SIDE_MM);
  if (tooSmall.length > 0) return { status: 'invalid', error: 'too-small', fields: tooSmall };
  const tooLarge = BOTH.filter((field) => millimetres[field] > MAX_BOARD_SIDE_MM);
  if (tooLarge.length > 0) return { status: 'invalid', error: 'too-large', fields: tooLarge };

  const aspect = width / height;
  if (aspect > MAX_BOARD_ASPECT || aspect < MIN_BOARD_ASPECT) {
    return { status: 'invalid', error: 'too-thin', fields: BOTH };
  }

  return { status: 'valid', size: { width, height, unit: input.unit } };
}

/** Width ÷ height. The unit does not matter. */
export function realSizeAspect(size: RealSize): number {
  return size.width / size.height;
}

export interface BoardArea {
  value: number;
  /** Square feet for feet and inches, square metres for centimetres and millimetres. */
  unit: 'sq-ft' | 'sq-m';
}

/** The board's area, in the unit sign makers price by. */
export function realSizeArea(size: RealSize): BoardArea {
  const squareMillimetres =
    toMillimetres(size.width, size.unit) * toMillimetres(size.height, size.unit);
  return isImperial(size.unit)
    ? { value: squareMillimetres / (304.8 * 304.8), unit: 'sq-ft' }
    : { value: squareMillimetres / 1_000_000, unit: 'sq-m' };
}

export function realSizesEqual(a: RealSize | undefined, b: RealSize | undefined): boolean {
  if (a === undefined || b === undefined) return a === b;
  return a.width === b.width && a.height === b.height && a.unit === b.unit;
}

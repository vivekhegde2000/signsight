import { describe, expect, it } from 'vitest';

import { parseRealSize, realSizeArea, realSizeAspect, realSizesEqual } from './realSize';

describe('parseRealSize', () => {
  it('treats two empty fields as "no size"', () => {
    expect(parseRealSize({ width: '', height: ' ', unit: 'ft' })).toEqual({ status: 'empty' });
  });

  it('accepts a sensible size', () => {
    expect(parseRealSize({ width: '8', height: '2.5', unit: 'ft' })).toEqual({
      status: 'valid',
      size: { width: 8, height: 2.5, unit: 'ft' },
    });
    expect(parseRealSize({ width: '२४०', height: '75', unit: 'cm' })).toEqual({
      status: 'valid',
      size: { width: 240, height: 75, unit: 'cm' },
    });
  });

  it('asks for the missing side', () => {
    expect(parseRealSize({ width: '8', height: '', unit: 'ft' })).toEqual({
      status: 'invalid',
      error: 'incomplete',
      fields: ['height'],
    });
    expect(parseRealSize({ width: '', height: '2', unit: 'ft' })).toMatchObject({
      fields: ['width'],
    });
  });

  it('points at whichever side is not a number', () => {
    expect(parseRealSize({ width: 'eight', height: '2', unit: 'ft' })).toEqual({
      status: 'invalid',
      error: 'not-a-number',
      fields: ['width'],
    });
    expect(parseRealSize({ width: '0', height: '-', unit: 'ft' })).toMatchObject({
      error: 'not-a-number',
      fields: ['width', 'height'],
    });
  });

  it('catches a size in the wrong unit', () => {
    // 8 × 2.5 mm: almost certainly meant feet.
    expect(parseRealSize({ width: '8', height: '2.5', unit: 'mm' })).toEqual({
      status: 'invalid',
      error: 'too-small',
      fields: ['width', 'height'],
    });
    // 2400 × 750 ft: almost certainly meant millimetres.
    expect(parseRealSize({ width: '2400', height: '750', unit: 'ft' })).toEqual({
      status: 'invalid',
      error: 'too-large',
      fields: ['width', 'height'],
    });
  });

  it('accepts the limits themselves', () => {
    expect(parseRealSize({ width: '1', height: '1', unit: 'cm' }).status).toBe('valid');
    expect(parseRealSize({ width: '100000', height: '4000', unit: 'mm' }).status).toBe('valid');
  });

  it('refuses a shape too long and thin to be a board', () => {
    expect(parseRealSize({ width: '30', height: '1', unit: 'ft' })).toEqual({
      status: 'invalid',
      error: 'too-thin',
      fields: ['width', 'height'],
    });
    expect(parseRealSize({ width: '25', height: '1', unit: 'ft' }).status).toBe('valid');
    expect(parseRealSize({ width: '1', height: '26', unit: 'ft' }).status).toBe('invalid');
  });
});

describe('derived values', () => {
  it('gives the shape, whatever the unit', () => {
    expect(realSizeAspect({ width: 8, height: 2.5, unit: 'ft' })).toBe(3.2);
    expect(realSizeAspect({ width: 600, height: 1800, unit: 'mm' })).toBeCloseTo(1 / 3, 12);
  });

  it('gives the area in square feet for imperial units', () => {
    expect(realSizeArea({ width: 8, height: 2.5, unit: 'ft' })).toEqual({
      value: 20,
      unit: 'sq-ft',
    });
    const inches = realSizeArea({ width: 24, height: 12, unit: 'in' });
    expect(inches.unit).toBe('sq-ft');
    expect(inches.value).toBeCloseTo(2, 10);
  });

  it('gives the area in square metres for metric units', () => {
    const area = realSizeArea({ width: 240, height: 75, unit: 'cm' });
    expect(area.unit).toBe('sq-m');
    expect(area.value).toBeCloseTo(1.8, 10);
  });

  it('compares sizes, including "no size"', () => {
    const size = { width: 8, height: 2, unit: 'ft' } as const;
    expect(realSizesEqual(size, { ...size })).toBe(true);
    expect(realSizesEqual(size, { ...size, unit: 'in' })).toBe(false);
    expect(realSizesEqual(undefined, undefined)).toBe(true);
    expect(realSizesEqual(size, undefined)).toBe(false);
  });
});

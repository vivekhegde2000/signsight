import { describe, expect, it } from 'vitest';

import {
  convertLength,
  formatLength,
  formatNumber,
  isImperial,
  isLengthUnit,
  LENGTH_UNITS,
  lengthToInputValue,
  parseDecimal,
  toMillimetres,
} from './length';

describe('conversion', () => {
  it('converts every unit to millimetres', () => {
    expect(toMillimetres(1, 'ft')).toBe(304.8);
    expect(toMillimetres(1, 'in')).toBe(25.4);
    expect(toMillimetres(1, 'cm')).toBe(10);
    expect(toMillimetres(1, 'mm')).toBe(1);
  });

  it('converts between units', () => {
    expect(convertLength(8, 'ft', 'in')).toBeCloseTo(96, 10);
    expect(convertLength(2.5, 'ft', 'cm')).toBeCloseTo(76.2, 10);
    expect(convertLength(1200, 'mm', 'ft')).toBeCloseTo(3.937, 3);
  });

  it('returns the same value when the units match', () => {
    expect(convertLength(0.1, 'cm', 'cm')).toBe(0.1);
  });

  it('round-trips through every unit', () => {
    for (const from of LENGTH_UNITS) {
      for (const to of LENGTH_UNITS) {
        expect(convertLength(convertLength(7.25, from, to), to, from)).toBeCloseTo(7.25, 10);
      }
    }
  });

  it('knows which units are imperial', () => {
    expect(LENGTH_UNITS.filter(isImperial)).toEqual(['ft', 'in']);
  });

  it('recognises stored unit values', () => {
    expect(isLengthUnit('ft')).toBe(true);
    expect(isLengthUnit('yd')).toBe(false);
    expect(isLengthUnit(undefined)).toBe(false);
    expect(isLengthUnit(3)).toBe(false);
  });
});

describe('parseDecimal', () => {
  it.each([
    ['8', 8],
    ['2.5', 2.5],
    ['2,5', 2.5],
    ['.75', 0.75],
    ['2.', 2],
    ['  12 ', 12],
    ['007', 7],
    ['0', 0],
  ])('reads %j as %d', (raw, value) => {
    expect(parseDecimal(raw)).toBe(value);
  });

  it.each([
    ['Devanagari', '८.५', 8.5],
    ['Kannada', '೨೪', 24],
    ['Bengali', '১০', 10],
    ['Tamil', '௩', 3],
    ['Gujarati', '૧૨.૫', 12.5],
    ['full-width', '１２', 12],
  ])('reads %s digits', (_, raw, value) => {
    expect(parseDecimal(raw)).toBe(value);
  });

  it.each([
    '',
    '   ',
    '.',
    'abc',
    '8 ft',
    '-2',
    '+2',
    '1e3',
    '1,200.5',
    '2..5',
    '½',
    '8 2',
    'Infinity',
  ])('refuses %j', (raw) => {
    expect(parseDecimal(raw)).toBeNull();
  });
});

describe('display', () => {
  it('formats a length with its unit', () => {
    expect(formatLength(8, 'ft', 'en')).toBe('8 ft');
    expect(formatLength(2.5, 'in', 'en')).toBe('2.5 in');
    expect(formatLength(120, 'cm', 'en')).toBe('120 cm');
    expect(formatLength(1200, 'mm', 'en')).toBe('1,200 mm');
    expect(formatLength(3.14159, 'ft', 'en')).toBe('3.14 ft');
  });

  it('formats a plain number in the reader’s locale', () => {
    expect(formatNumber(1234.5, 'en')).toBe('1,234.5');
    expect(formatNumber(3.2, 'en', 1)).toBe('3.2');
    expect(formatNumber(1234.5, 'en-IN')).toBe('1,234.5');
    expect(formatNumber(123456, 'en-IN')).toBe('1,23,456');
  });

  it('writes input values without grouping and with at most three decimals', () => {
    expect(lengthToInputValue(1200)).toBe('1200');
    expect(lengthToInputValue(2.5)).toBe('2.5');
    expect(lengthToInputValue(1 / 3)).toBe('0.333');
  });
});

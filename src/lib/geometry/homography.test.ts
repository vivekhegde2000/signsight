import { describe, expect, it } from 'vitest';

import {
  IDENTITY,
  invert,
  multiply,
  normalize,
  quadToQuad,
  rectToQuad,
  squareToQuad,
  transformPoint,
  type Mat3,
} from './homography';
import type { Point, Quad } from './point';

const UNIT_SQUARE: Quad = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

/** A board photographed from the left and slightly below: a true perspective quad. */
const PERSPECTIVE: Quad = [
  { x: 0.18, y: 0.2 },
  { x: 0.74, y: 0.27 },
  { x: 0.71, y: 0.44 },
  { x: 0.2, y: 0.47 },
];

/** A parallelogram: the photo was taken square-on, so the map is affine. */
const PARALLELOGRAM: Quad = [
  { x: 0.1, y: 0.2 },
  { x: 0.6, y: 0.3 },
  { x: 0.7, y: 0.6 },
  { x: 0.2, y: 0.5 },
];

function expectPoint(actual: Point | null, expected: Point, digits = 10): void {
  expect(actual).not.toBeNull();
  expect(actual?.x).toBeCloseTo(expected.x, digits);
  expect(actual?.y).toBeCloseTo(expected.y, digits);
}

function expectMatrix(actual: Mat3 | null, expected: Mat3, digits = 10): void {
  expect(actual).not.toBeNull();
  actual?.forEach((value, index) => {
    expect(value).toBeCloseTo(expected[index] ?? Number.NaN, digits);
  });
}

function required<T>(value: T | null): T {
  if (value === null) throw new Error('expected a value');
  return value;
}

/** Where two lines (each through two points) cross. */
function intersect(a1: Point, a2: Point, b1: Point, b2: Point): Point {
  const d = (a1.x - a2.x) * (b1.y - b2.y) - (a1.y - a2.y) * (b1.x - b2.x);
  const s = a1.x * a2.y - a1.y * a2.x;
  const t = b1.x * b2.y - b1.y * b2.x;
  return {
    x: (s * (b1.x - b2.x) - (a1.x - a2.x) * t) / d,
    y: (s * (b1.y - b2.y) - (a1.y - a2.y) * t) / d,
  };
}

describe('squareToQuad', () => {
  it('is the identity for the unit square', () => {
    expectMatrix(squareToQuad(UNIT_SQUARE), IDENTITY);
  });

  it('is a plain scale and shift for an axis-aligned rectangle', () => {
    const rectangle: Quad = [
      { x: 3, y: 4 },
      { x: 5, y: 4 },
      { x: 5, y: 7 },
      { x: 3, y: 7 },
    ];
    expectMatrix(squareToQuad(rectangle), [2, 0, 3, 0, 3, 4, 0, 0, 1]);
  });

  it.each([
    ['perspective', PERSPECTIVE],
    ['parallelogram', PARALLELOGRAM],
  ])('sends each corner of the unit square to the matching corner (%s)', (_, quad) => {
    const m = required(squareToQuad(quad));
    UNIT_SQUARE.forEach((corner, index) => {
      expectPoint(transformPoint(m, corner), quad[index as 0 | 1 | 2 | 3]);
    });
  });

  it('is affine (no perspective terms) for a parallelogram', () => {
    const m = required(squareToQuad(PARALLELOGRAM));
    expect(m[6]).toBeCloseTo(0, 12);
    expect(m[7]).toBeCloseTo(0, 12);
  });

  it('sends the centre of the square to where the diagonals cross, not to the average of the corners', () => {
    const m = required(squareToQuad(PERSPECTIVE));
    const diagonalsCross = intersect(
      PERSPECTIVE[0],
      PERSPECTIVE[2],
      PERSPECTIVE[1],
      PERSPECTIVE[3],
    );
    const average = {
      x: PERSPECTIVE.reduce((sum, p) => sum + p.x, 0) / 4,
      y: PERSPECTIVE.reduce((sum, p) => sum + p.y, 0) / 4,
    };

    const centre = transformPoint(m, { x: 0.5, y: 0.5 });
    expectPoint(centre, diagonalsCross);
    expect(Math.abs((centre?.x ?? 0) - average.x)).toBeGreaterThan(0.005);
  });

  it('keeps straight lines straight', () => {
    const m = required(squareToQuad(PERSPECTIVE));
    const points = [0, 0.2, 0.45, 0.8, 1].map((t) => required(transformPoint(m, { x: t, y: 0.3 })));
    const [first, ...rest] = points;
    const last = points.at(-1);
    if (!first || !last) throw new Error('unreachable');
    for (const p of rest) {
      const crossProduct =
        (last.x - first.x) * (p.y - first.y) - (last.y - first.y) * (p.x - first.x);
      expect(crossProduct).toBeCloseTo(0, 12);
    }
  });

  it.each<[string, Quad]>([
    [
      'three corners on one line',
      [
        { x: 0, y: 0 },
        { x: 0.5, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ],
    ],
    [
      'all four corners on one line',
      [
        { x: 0, y: 0 },
        { x: 0.3, y: 0.3 },
        { x: 0.6, y: 0.6 },
        { x: 1, y: 1 },
      ],
    ],
    [
      'every corner at the same point',
      [
        { x: 0.4, y: 0.4 },
        { x: 0.4, y: 0.4 },
        { x: 0.4, y: 0.4 },
        { x: 0.4, y: 0.4 },
      ],
    ],
    [
      'a corner that is not a number',
      [
        { x: Number.NaN, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
      ],
    ],
  ])('returns null for a degenerate quad: %s', (_, quad) => {
    expect(squareToQuad(quad)).toBeNull();
  });

  it('works at pixel scale as well as in photo space', () => {
    const pixels: Quad = [
      { x: 737, y: 614 },
      { x: 3031, y: 829 },
      { x: 2908, y: 1352 },
      { x: 819, y: 1443 },
    ];
    const m = required(squareToQuad(pixels));
    expectPoint(transformPoint(m, { x: 1, y: 1 }), pixels[2], 6);
  });
});

describe('invert', () => {
  it('undoes a perspective transform', () => {
    const m = required(squareToQuad(PERSPECTIVE));
    expectMatrix(normalize(multiply(m, required(invert(m)))), IDENTITY);
    expectMatrix(normalize(multiply(required(invert(m)), m)), IDENTITY);
  });

  it('maps every corner back to the unit square', () => {
    const inverse = required(invert(required(squareToQuad(PERSPECTIVE))));
    PERSPECTIVE.forEach((corner, index) => {
      expectPoint(transformPoint(inverse, corner), UNIT_SQUARE[index as 0 | 1 | 2 | 3]);
    });
  });

  it('returns null for a singular matrix', () => {
    expect(invert([1, 2, 3, 2, 4, 6, 0, 0, 1])).toBeNull();
    expect(invert([0, 0, 0, 0, 0, 0, 0, 0, 0])).toBeNull();
    expect(invert([Number.NaN, 0, 0, 0, 1, 0, 0, 0, 1])).toBeNull();
  });

  it('normalises the result so its last entry is 1', () => {
    const inverse = required(invert([2, 0, 0, 0, 2, 0, 0, 0, 2]));
    expectMatrix(inverse, IDENTITY);
  });
});

describe('transformPoint', () => {
  it('returns null for a point sent to infinity', () => {
    // w = x - 1: the line x = 1 is this transform's horizon.
    const m: Mat3 = [1, 0, 0, 0, 1, 0, 1, 0, -1];
    expect(transformPoint(m, { x: 1, y: 0.5 })).toBeNull();
    expect(transformPoint(m, { x: 2, y: 0.5 })).toEqual({ x: 2, y: 0.5 });
  });
});

describe('rectToQuad', () => {
  const width = 1000;
  const height = 312.5;
  const designCorners: Quad = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ];

  it('sends the corners of the design onto the placement', () => {
    const m = required(rectToQuad(width, height, PERSPECTIVE));
    designCorners.forEach((corner, index) => {
      expectPoint(transformPoint(m, corner), PERSPECTIVE[index as 0 | 1 | 2 | 3]);
    });
  });

  it('has an inverse that finds the design point under any photo point', () => {
    const m = required(rectToQuad(width, height, PERSPECTIVE));
    const inverse = required(invert(m));
    const design = { x: 640, y: 77 };
    expectPoint(transformPoint(inverse, required(transformPoint(m, design))), design, 8);
  });

  it.each([
    [0, 100],
    [100, 0],
    [-1, 100],
    [Number.POSITIVE_INFINITY, 100],
  ])('returns null for a %s × %s rectangle', (w, h) => {
    expect(rectToQuad(w, h, PERSPECTIVE)).toBeNull();
  });
});

describe('quadToQuad', () => {
  it('maps one placement onto another, corner to corner', () => {
    const m = required(quadToQuad(PARALLELOGRAM, PERSPECTIVE));
    PARALLELOGRAM.forEach((corner, index) => {
      expectPoint(transformPoint(m, corner), PERSPECTIVE[index as 0 | 1 | 2 | 3]);
    });
  });

  it('is undone by the reverse mapping', () => {
    const there = required(quadToQuad(PARALLELOGRAM, PERSPECTIVE));
    const back = required(quadToQuad(PERSPECTIVE, PARALLELOGRAM));
    expectMatrix(normalize(multiply(back, there)), IDENTITY);
  });

  it('returns null when either quad is degenerate', () => {
    const flat: Quad = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: 0 },
    ];
    expect(quadToQuad(flat, PERSPECTIVE)).toBeNull();
    expect(quadToQuad(PERSPECTIVE, flat)).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';

import { distance, type Point, type Quad } from './point';
import {
  clampToPhoto,
  edgeMidpoint,
  findQuadProblem,
  isValidQuad,
  moveCorner,
  translateQuad,
} from './quad';

const LANDSCAPE = 4 / 3;

const SQUARE: Quad = [
  { x: 0.2, y: 0.2 },
  { x: 0.8, y: 0.2 },
  { x: 0.8, y: 0.8 },
  { x: 0.2, y: 0.8 },
];

const BOARD: Quad = [
  { x: 0.2, y: 0.22 },
  { x: 0.8, y: 0.22 },
  { x: 0.8, y: 0.42 },
  { x: 0.2, y: 0.42 },
];

describe('findQuadProblem', () => {
  it('accepts a rectangle and a perspective quad', () => {
    expect(findQuadProblem(BOARD, LANDSCAPE)).toBeNull();
    expect(
      findQuadProblem(
        [
          { x: 0.1, y: 0.1 },
          { x: 0.9, y: 0.25 },
          { x: 0.85, y: 0.5 },
          { x: 0.15, y: 0.6 },
        ],
        LANDSCAPE,
      ),
    ).toBeNull();
  });

  it('accepts corners exactly on the edge of the photo', () => {
    const full: Quad = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    expect(findQuadProblem(full, LANDSCAPE)).toBeNull();
  });

  it('refuses a corner outside the photo, or one that is not a number', () => {
    expect(findQuadProblem([{ x: -0.01, y: 0.2 }, BOARD[1], BOARD[2], BOARD[3]], LANDSCAPE)).toBe(
      'outside-photo',
    );
    expect(findQuadProblem([BOARD[0], BOARD[1], { x: 0.8, y: 1.2 }, BOARD[3]], LANDSCAPE)).toBe(
      'outside-photo',
    );
    expect(
      findQuadProblem([BOARD[0], { x: Number.NaN, y: 0 }, BOARD[2], BOARD[3]], LANDSCAPE),
    ).toBe('outside-photo');
  });

  it('refuses a bow tie (two edges crossing)', () => {
    expect(findQuadProblem([SQUARE[0], SQUARE[1], SQUARE[3], SQUARE[2]], LANDSCAPE)).toBe(
      'not-convex',
    );
  });

  it('refuses a mirrored board (corners in the wrong order)', () => {
    expect(findQuadProblem([SQUARE[1], SQUARE[0], SQUARE[3], SQUARE[2]], LANDSCAPE)).toBe(
      'not-convex',
    );
    // Counter-clockwise: the same outline, walked the other way round.
    expect(findQuadProblem([SQUARE[0], SQUARE[3], SQUARE[2], SQUARE[1]], LANDSCAPE)).toBe(
      'not-convex',
    );
  });

  it('refuses a dented (concave) outline', () => {
    expect(findQuadProblem([SQUARE[0], SQUARE[1], SQUARE[2], { x: 0.6, y: 0.5 }], LANDSCAPE)).toBe(
      'not-convex',
    );
  });

  it('refuses a flat corner, on the line between its neighbours', () => {
    // The top-right corner pulled onto the diagonal from top-left to bottom-right.
    // Exactly flat sits on the boundary between "dented" and "too flat"; float
    // rounding decides which, and either way it is refused.
    const flat: Quad = [SQUARE[0], { x: 0.5, y: 0.5 }, SQUARE[2], SQUARE[3]];
    expect(['not-convex', 'too-sharp']).toContain(findQuadProblem(flat, LANDSCAPE));
    expect(isValidQuad(flat, LANDSCAPE)).toBe(false);
  });

  it('refuses a needle-sharp corner', () => {
    const sliver: Quad = [
      { x: 0.1, y: 0.5 },
      { x: 0.9, y: 0.47 },
      { x: 0.9, y: 0.53 },
      { x: 0.5, y: 0.52 },
    ];
    expect(findQuadProblem(sliver, LANDSCAPE)).toBe('too-sharp');
  });

  it('refuses a board too small to work with', () => {
    const tiny: Quad = [
      { x: 0.5, y: 0.5 },
      { x: 0.505, y: 0.5 },
      { x: 0.505, y: 0.505 },
      { x: 0.5, y: 0.505 },
    ];
    expect(findQuadProblem(tiny, LANDSCAPE)).toBe('too-small');
  });

  it('measures lengths in true proportion to the photo', () => {
    // 0.012 of the width is 0.016 of the height in a 4:3 photo (just enough),
    // but only 0.012 of the shorter side in a square one (too small).
    const narrow: Quad = [
      { x: 0.5, y: 0.3 },
      { x: 0.512, y: 0.3 },
      { x: 0.512, y: 0.5 },
      { x: 0.5, y: 0.5 },
    ];
    expect(findQuadProblem(narrow, LANDSCAPE)).toBeNull();
    expect(findQuadProblem(narrow, 1)).toBe('too-small');
  });

  it('rejects a meaningless photo aspect', () => {
    expect(() => findQuadProblem(BOARD, 0)).toThrow(RangeError);
    expect(() => findQuadProblem(BOARD, Number.NaN)).toThrow(RangeError);
  });
});

describe('moveCorner', () => {
  it('moves a corner freely while the placement stays valid', () => {
    const moved = moveCorner(BOARD, 0, { x: 0.15, y: 0.1 }, LANDSCAPE);
    expect(moved[0]).toEqual({ x: 0.15, y: 0.1 });
    expect(moved.slice(1)).toEqual(BOARD.slice(1));
  });

  it('never changes the other corners or the input', () => {
    const snapshot = structuredClone(BOARD);
    const moved = moveCorner(BOARD, 2, { x: 0.95, y: 0.9 }, LANDSCAPE);
    expect(BOARD).toEqual(snapshot);
    expect(moved[2]).not.toBe(BOARD[2]);
    expect(moved[0]).toBe(BOARD[0]);
  });

  it('stops at the edge of the photo', () => {
    const moved = moveCorner(BOARD, 0, { x: -0.3, y: -0.2 }, LANDSCAPE);
    expect(moved[0]).toEqual({ x: 0, y: 0 });
  });

  it.each<[string, 0 | 1 | 2 | 3, Point]>([
    ['past the opposite corner', 0, { x: 0.95, y: 0.95 }],
    ['across the next corner', 0, { x: 0.9, y: 0.3 }],
    ['below the bottom edge', 1, { x: 0.82, y: 0.7 }],
    ['onto another corner', 3, { x: 0.2, y: 0.22 }],
  ])(
    'keeps the placement valid when dragged %s, getting as close as it can',
    (_, index, target) => {
      const moved = moveCorner(SQUARE, index, target, LANDSCAPE);
      expect(isValidQuad(moved, LANDSCAPE)).toBe(true);
      expect(distance(moved[index], target)).toBeLessThan(distance(SQUARE[index], target));
    },
  );

  it('slides along the blocked direction instead of sticking', () => {
    // Dragging the top-left corner far down-left: it cannot pass the bottom
    // edge, but it can still follow the pointer to the left.
    const moved = moveCorner(SQUARE, 0, { x: 0.05, y: 0.98 }, LANDSCAPE);
    expect(isValidQuad(moved, LANDSCAPE)).toBe(true);
    expect(moved[0].x).toBeLessThan(0.2);
    expect(moved[0].y).toBeGreaterThan(0.2);
  });

  it('lets the user repair a placement that is already invalid', () => {
    const broken: Quad = [SQUARE[1], SQUARE[0], SQUARE[2], SQUARE[3]];
    const moved = moveCorner(broken, 0, { x: 0.1, y: 0.1 }, LANDSCAPE);
    expect(moved[0]).toEqual({ x: 0.1, y: 0.1 });
  });
});

describe('translateQuad', () => {
  it('moves every corner by the same amount', () => {
    const moved = translateQuad(BOARD, { x: 0.1, y: 0.3 });
    moved.forEach((corner, index) => {
      const original = BOARD[index as 0 | 1 | 2 | 3];
      expect(corner.x).toBeCloseTo(original.x + 0.1, 12);
      expect(corner.y).toBeCloseTo(original.y + 0.3, 12);
    });
  });

  it('stops at the edges of the photo without changing the shape', () => {
    const moved = translateQuad(BOARD, { x: 0.5, y: -0.9 });
    expect(Math.max(...moved.map((p) => p.x))).toBeCloseTo(1, 12);
    expect(Math.min(...moved.map((p) => p.y))).toBeCloseTo(0, 12);
    expect(moved[1].x - moved[0].x).toBeCloseTo(BOARD[1].x - BOARD[0].x, 12);
    expect(moved[3].y - moved[0].y).toBeCloseTo(BOARD[3].y - BOARD[0].y, 12);
  });
});

describe('helpers', () => {
  it('clamps a point into the photo', () => {
    expect(clampToPhoto({ x: -1, y: 2 })).toEqual({ x: 0, y: 1 });
    expect(clampToPhoto({ x: 0.3, y: 0.7 })).toEqual({ x: 0.3, y: 0.7 });
  });

  it('finds the middle of an edge', () => {
    expect(edgeMidpoint(BOARD, 0)).toEqual({ x: 0.5, y: 0.22 });
    expect(edgeMidpoint(BOARD, 3)).toEqual({ x: 0.2, y: 0.32 });
  });
});

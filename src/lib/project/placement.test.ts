import { describe, expect, it } from 'vitest';

import type { Quad } from '@/lib/geometry/point';

import {
  createProject,
  DEFAULT_CORNERS,
  MAX_BOARD_ASPECT,
  type Board,
  type Project,
} from './model';
import {
  boardAspect,
  isDefaultPlacement,
  placeBoard,
  resetPlacement,
  resizeBoard,
  updateBoard,
  usableCorners,
} from './placement';

const PHOTO_ASPECT = 4 / 3;

function sampleProject(): Project {
  let next = 1;
  return createProject(() => `id-${String(next++)}`, {
    name: 'Sri Ganesh Stores',
    variantName: 'Option 1',
    photoId: 'photo',
    thumbnailId: 'thumbnail',
    photoAspect: PHOTO_ASPECT,
    now: 1,
  });
}

function sampleBoard(): Board {
  const board = sampleProject().boards[0];
  if (!board) throw new Error('no board');
  // Three variants, as M6 will allow.
  const [design] = board.variants;
  if (!design) throw new Error('no design');
  return {
    ...board,
    variants: [design, { ...design, id: 'v2' }, { ...design, id: 'v3' }],
  };
}

/** A square-on rectangle 0.6 × 0.15 of a 4:3 photo: exactly 5.333 : 1. */
const WIDE: Quad = [
  { x: 0.2, y: 0.3 },
  { x: 0.8, y: 0.3 },
  { x: 0.8, y: 0.45 },
  { x: 0.2, y: 0.45 },
];

const aspects = (board: Board) => board.variants.map((design) => design.aspect);

describe('boardAspect', () => {
  it('comes from the real size when there is one', () => {
    const board = { corners: WIDE, realSize: { width: 6, height: 2, unit: 'ft' as const } };
    expect(boardAspect(board, PHOTO_ASPECT)).toBe(3);
  });

  it('is estimated from the corners otherwise', () => {
    expect(boardAspect({ corners: WIDE }, PHOTO_ASPECT)).toBeCloseTo((0.6 * 4) / 3 / 0.15, 9);
  });

  it('stays within the allowed shapes', () => {
    const strip: Quad = [
      { x: 0, y: 0.5 },
      { x: 1, y: 0.5 },
      { x: 1, y: 0.52 },
      { x: 0, y: 0.52 },
    ];
    expect(boardAspect({ corners: strip }, 4)).toBe(MAX_BOARD_ASPECT);
  });
});

describe('new boards', () => {
  it('start with the shape of the default corners on the photo', () => {
    const board = sampleBoard();
    expect(board.variants[0]?.aspect).toBeCloseTo(boardAspect(board, PHOTO_ASPECT), 9);
  });
});

describe('placeBoard', () => {
  it('moves the corners and gives every variant the new shape', () => {
    const board = sampleBoard();
    const placed = placeBoard(board, WIDE, PHOTO_ASPECT);

    expect(placed.corners).toEqual(WIDE);
    expect(placed.corners).not.toBe(WIDE);
    for (const aspect of aspects(placed)) expect(aspect).toBeCloseTo(16 / 3, 9);
  });

  it('keeps the real size’s shape when the board has one', () => {
    const sized = resizeBoard(sampleBoard(), { width: 6, height: 2, unit: 'ft' }, PHOTO_ASPECT);
    const placed = placeBoard(sized, WIDE, PHOTO_ASPECT);
    expect(aspects(placed)).toEqual([3, 3, 3]);
  });

  it('returns the same board when the corners did not change', () => {
    const board = sampleBoard();
    expect(placeBoard(board, board.corners, PHOTO_ASPECT)).toBe(board);
  });

  it('refuses an invalid placement', () => {
    const bowTie: Quad = [WIDE[0], WIDE[1], WIDE[3], WIDE[2]];
    expect(() => placeBoard(sampleBoard(), bowTie, PHOTO_ASPECT)).toThrow(RangeError);
  });

  it('does not change the board it was given', () => {
    const board = sampleBoard();
    const snapshot = structuredClone(board);
    placeBoard(board, WIDE, PHOTO_ASPECT);
    expect(board).toEqual(snapshot);
  });
});

describe('resetPlacement', () => {
  it('puts the corners back at the default position', () => {
    const reset = resetPlacement(placeBoard(sampleBoard(), WIDE, PHOTO_ASPECT), PHOTO_ASPECT);
    expect(reset.corners).toEqual(DEFAULT_CORNERS);
    expect(isDefaultPlacement(reset.corners)).toBe(true);
  });
});

describe('resizeBoard', () => {
  it('sets the size and gives every variant its shape', () => {
    const resized = resizeBoard(sampleBoard(), { width: 8, height: 2.5, unit: 'ft' }, PHOTO_ASPECT);
    expect(resized.realSize).toEqual({ width: 8, height: 2.5, unit: 'ft' });
    expect(aspects(resized)).toEqual([3.2, 3.2, 3.2]);
  });

  it('clears the size, leaving no empty field behind, and goes back to the corners’ shape', () => {
    const placed = placeBoard(sampleBoard(), WIDE, PHOTO_ASPECT);
    const sized = resizeBoard(placed, { width: 1, height: 1, unit: 'ft' }, PHOTO_ASPECT);
    const cleared = resizeBoard(sized, null, PHOTO_ASPECT);

    expect('realSize' in cleared).toBe(false);
    for (const aspect of aspects(cleared)) expect(aspect).toBeCloseTo(16 / 3, 9);
  });

  it('returns the same board when the size did not change', () => {
    const sized = resizeBoard(sampleBoard(), { width: 8, height: 2, unit: 'ft' }, PHOTO_ASPECT);
    expect(resizeBoard(sized, { width: 8, height: 2, unit: 'ft' }, PHOTO_ASPECT)).toBe(sized);
    const board = sampleBoard();
    expect(resizeBoard(board, null, PHOTO_ASPECT)).toBe(board);
  });

  it('keeps variants whose shape already matches', () => {
    const sized = resizeBoard(sampleBoard(), { width: 8, height: 2, unit: 'ft' }, PHOTO_ASPECT);
    const sameShape = resizeBoard(sized, { width: 96, height: 24, unit: 'in' }, PHOTO_ASPECT);
    expect(sameShape.variants[0]).toBe(sized.variants[0]);
  });
});

describe('usableCorners', () => {
  it('keeps a valid placement', () => {
    expect(usableCorners(WIDE, PHOTO_ASPECT)).toBe(WIDE);
  });

  it('falls back to the default position for damaged corners', () => {
    const broken: Quad = [WIDE[1], WIDE[0], WIDE[2], { x: 2, y: Number.NaN }];
    expect(usableCorners(broken, PHOTO_ASPECT)).toEqual(DEFAULT_CORNERS);
  });
});

describe('updateBoard', () => {
  it('changes only the board with that id', () => {
    const project = sampleProject();
    const boardId = project.boards[0]?.id ?? '';
    const updated = updateBoard(project, boardId, (board) => placeBoard(board, WIDE, PHOTO_ASPECT));

    expect(updated).not.toBe(project);
    expect(updated.boards[0]?.corners).toEqual(WIDE);
    expect(project.boards[0]?.corners).toEqual(DEFAULT_CORNERS);
  });

  it('returns the same project when nothing changed', () => {
    const project = sampleProject();
    expect(updateBoard(project, 'missing', () => sampleBoard())).toBe(project);
    expect(updateBoard(project, project.boards[0]?.id ?? '', (board) => board)).toBe(project);
  });
});

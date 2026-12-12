/**
 * Board placement rules (P1-02, P1-03): where the board sits on the photo,
 * and the shape its designs take from that placement or from its real size.
 *
 * Invariant kept by every change here: all of a board's design variants have
 * the board's aspect. It comes from the real size when one is entered, and is
 * estimated from the marked corners otherwise.
 */
import { estimateAspect } from '@/lib/geometry/aspect';
import { copyQuad, quadsEqual, type Quad } from '@/lib/geometry/point';
import { isValidQuad } from '@/lib/geometry/quad';

import {
  clampAspect,
  DEFAULT_CORNERS,
  DEFAULT_DESIGN_ASPECT,
  type Board,
  type Project,
  type RealSize,
} from './model';
import { realSizeAspect, realSizesEqual } from './realSize';

/** Aspects closer than this are the same shape: avoids rewriting designs over rounding noise. */
const ASPECT_TOLERANCE = 1e-6;

/** The shape the board's designs should have: from the real size, or from the corners. */
export function boardAspect(
  board: Pick<Board, 'corners' | 'realSize'>,
  photoAspect: number,
): number {
  if (board.realSize) return clampAspect(realSizeAspect(board.realSize));
  return clampAspect(estimateAspect(board.corners, photoAspect) ?? DEFAULT_DESIGN_ASPECT);
}

/** The board with every variant set to `aspect`. Unchanged variants keep their identity. */
function withAspect(board: Board, aspect: number): Board {
  if (board.variants.every((design) => Math.abs(design.aspect - aspect) <= ASPECT_TOLERANCE)) {
    return board;
  }
  return {
    ...board,
    variants: board.variants.map((design) =>
      Math.abs(design.aspect - aspect) <= ASPECT_TOLERANCE ? design : { ...design, aspect },
    ),
  };
}

/**
 * Move the board's corners. Returns the same board when nothing changed, and
 * refuses an invalid placement (it would render a folded or mirrored board).
 */
export function placeBoard(board: Board, corners: Quad, photoAspect: number): Board {
  if (!isValidQuad(corners, photoAspect)) {
    throw new RangeError('placeBoard: the corners do not form a valid placement');
  }
  if (quadsEqual(board.corners, corners, 0)) return board;
  const placed: Board = { ...board, corners: copyQuad(corners) };
  return withAspect(placed, boardAspect(placed, photoAspect));
}

/** Put the corners back where a new board starts. */
export function resetPlacement(board: Board, photoAspect: number): Board {
  return placeBoard(board, DEFAULT_CORNERS, photoAspect);
}

/** Set the board's real size, or clear it with `null` (the shape then comes from the corners). */
export function resizeBoard(board: Board, realSize: RealSize | null, photoAspect: number): Board {
  if (realSizesEqual(board.realSize, realSize ?? undefined)) return board;
  // exactOptionalPropertyTypes: a cleared size is left out, never stored as `undefined`.
  const { realSize: _previous, ...rest } = board;
  const resized: Board = realSize ? { ...rest, realSize: { ...realSize } } : rest;
  return withAspect(resized, boardAspect(resized, photoAspect));
}

/**
 * The corners to edit. Stored corners that are not a valid placement (from an
 * older version, a damaged record or a bug) are replaced by the default
 * position, so the editor always starts from something it can work with.
 */
export function usableCorners(corners: Quad, photoAspect: number): Quad {
  return isValidQuad(corners, photoAspect) ? corners : DEFAULT_CORNERS;
}

export function isDefaultPlacement(corners: Quad): boolean {
  return quadsEqual(corners, DEFAULT_CORNERS);
}

/** Apply `change` to one board of a project. Returns the same project when nothing changed. */
export function updateBoard(
  project: Project,
  boardId: string,
  change: (board: Board) => Board,
): Project {
  const current = project.boards.find((board) => board.id === boardId);
  if (!current) return project;
  const next = change(current);
  if (next === current) return project;
  return { ...project, boards: project.boards.map((board) => (board === current ? next : board)) };
}

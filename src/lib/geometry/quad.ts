/**
 * Rules for a board's four corners, and the moves that keep them valid.
 *
 * A placement is valid when the corners form a convex quadrilateral in the
 * stored order (top-left, top-right, bottom-right, bottom-left, clockwise on
 * screen), lie inside the photo, are not tiny, and have no needle-sharp or
 * nearly flat corner. Anything else would render a folded, mirrored or
 * collapsed board.
 *
 * Checks run in "square" space: photo space stretched so one unit is the
 * photo's shorter side on both axes. Lengths and angles are then true to the
 * picture whatever the photo's shape.
 */
import {
  clamp,
  CORNER_INDICES,
  distance,
  lerpPoint,
  mapQuad,
  withCorner,
  type CornerIndex,
  type Point,
  type Quad,
} from './point';

/** Shortest allowed edge, as a fraction of the photo's shorter side. */
export const MIN_EDGE_LENGTH = 0.015;

/** Corners sharper than this, or flatter than 180° minus this, are refused. */
export const MIN_CORNER_ANGLE_DEGREES = 12;

const MIN_TURN_SINE = Math.sin((MIN_CORNER_ANGLE_DEGREES * Math.PI) / 180);

export type QuadProblem = 'outside-photo' | 'too-small' | 'not-convex' | 'too-sharp';

/** Scale factors from photo space to square space for a photo of this aspect (width / height). */
function squareScale(photoAspect: number): Point {
  return photoAspect >= 1 ? { x: photoAspect, y: 1 } : { x: 1, y: 1 / photoAspect };
}

function toSquare(quad: Quad, photoAspect: number): Quad {
  const scale = squareScale(photoAspect);
  return mapQuad(quad, ({ x, y }) => ({ x: x * scale.x, y: y * scale.y }));
}

function isUsableAspect(photoAspect: number): boolean {
  return Number.isFinite(photoAspect) && photoAspect > 0;
}

/** Why a placement is not valid, or `null` when it is. */
export function findQuadProblem(quad: Quad, photoAspect: number): QuadProblem | null {
  if (!isUsableAspect(photoAspect))
    throw new RangeError(`Invalid photo aspect ${String(photoAspect)}`);

  for (const { x, y } of quad) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) {
      return 'outside-photo';
    }
  }

  const square = toSquare(quad, photoAspect);
  let tooSharp = false;
  let tooSmall = false;

  for (const i of CORNER_INDICES) {
    const previous = square[((i + 3) % 4) as CornerIndex];
    const current = square[i];
    const next = square[((i + 1) % 4) as CornerIndex];
    const inX = current.x - previous.x;
    const inY = current.y - previous.y;
    const outX = next.x - current.x;
    const outY = next.y - current.y;
    const inLength = Math.hypot(inX, inY);
    const outLength = Math.hypot(outX, outY);

    if (inLength < MIN_EDGE_LENGTH) tooSmall = true;
    if (inLength === 0 || outLength === 0) continue;

    // The sine of the turn at this corner. Clockwise on screen (y down) is
    // positive; any non-positive turn means a fold or a mirrored board.
    const turnSine = (inX * outY - inY * outX) / (inLength * outLength);
    if (turnSine <= 0) return 'not-convex';
    if (turnSine < MIN_TURN_SINE) tooSharp = true;
  }

  if (tooSmall) return 'too-small';
  if (tooSharp) return 'too-sharp';
  return null;
}

export function isValidQuad(quad: Quad, photoAspect: number): boolean {
  return findQuadProblem(quad, photoAspect) === null;
}

/** Keep a point inside the photo. */
export function clampToPhoto(point: Point): Point {
  return { x: clamp(point.x, 0, 1), y: clamp(point.y, 0, 1) };
}

/** Bisection steps when searching for the furthest valid position: precise to 1/65536 of the move. */
const SEARCH_STEPS = 16;

/**
 * Move one corner towards `target`, as far as the placement stays valid.
 *
 * When the full move is not allowed, the corner slides: it may move along one
 * axis only, or part of the way, whichever ends closest to `target`. Dragging
 * a corner against an edge then feels like sliding along it, not getting stuck.
 *
 * If `quad` itself is invalid (it never should be), the move is allowed as
 * long as it stays inside the photo, so the user can always repair it.
 */
export function moveCorner(
  quad: Quad,
  index: CornerIndex,
  target: Point,
  photoAspect: number,
): Quad {
  const goal = clampToPhoto(target);
  const full = withCorner(quad, index, goal);
  if (isValidQuad(full, photoAspect) || !isValidQuad(quad, photoAspect)) return full;

  const start = quad[index];
  const candidates: Point[] = [];

  for (const slide of [
    { x: goal.x, y: start.y },
    { x: start.x, y: goal.y },
  ]) {
    if (isValidQuad(withCorner(quad, index, slide), photoAspect)) candidates.push(slide);
  }

  // Furthest valid point on the straight line towards the goal. The start is
  // valid and the goal is not, so a boundary lies between them.
  let valid = 0;
  let invalid = 1;
  for (let step = 0; step < SEARCH_STEPS; step += 1) {
    const middle = (valid + invalid) / 2;
    if (isValidQuad(withCorner(quad, index, lerpPoint(start, goal, middle)), photoAspect)) {
      valid = middle;
    } else {
      invalid = middle;
    }
  }
  candidates.push(lerpPoint(start, goal, valid));

  const best = candidates.reduce((closest, candidate) =>
    distance(candidate, goal) < distance(closest, goal) ? candidate : closest,
  );
  return withCorner(quad, index, best);
}

/**
 * Move the whole placement by `delta` (photo space), stopping at the edges of
 * the photo so its shape never changes.
 */
export function translateQuad(quad: Quad, delta: Point): Quad {
  const xs = quad.map(({ x }) => x);
  const ys = quad.map(({ y }) => y);
  const dx = clamp(delta.x, -Math.min(...xs), 1 - Math.max(...xs));
  const dy = clamp(delta.y, -Math.min(...ys), 1 - Math.max(...ys));
  return mapQuad(quad, ({ x, y }) => ({ x: x + dx, y: y + dy }));
}

/** The point halfway along the edge from corner `from` to the next corner. */
export function edgeMidpoint(quad: Quad, from: CornerIndex): Point {
  return lerpPoint(quad[from], quad[((from + 1) % 4) as CornerIndex], 0.5);
}

/**
 * Planar homographies: the projective transform that maps one quadrilateral
 * onto another (D-005). The compositor uses the inverse to sample the flat
 * design for every pixel of the photo, which gives exact perspective with no
 * triangle seams.
 *
 * Matrices are 3 × 3, row-major, acting on column vectors:
 *
 *     [x', y', w']ᵀ = M · [x, y, 1]ᵀ,   result = (x' / w', y' / w')
 *
 * Every function is pure, and returns `null` instead of a matrix full of
 * `Infinity`/`NaN` when the input is degenerate (for example three collinear
 * corners), so callers must handle that case explicitly.
 */
import type { Point, Quad } from './point';

export type Mat3 = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export const IDENTITY: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/**
 * Relative tolerance for "this determinant is zero". Float rounding on
 * collinear points leaves a residue around 1e-16 of the operands' size, far
 * below this; a real (if extreme) quadrilateral stays far above it.
 */
const SINGULAR_TOLERANCE = 1e-10;

/** `a · b`. Applying the result is the same as applying `b`, then `a`. */
export function multiply(a: Mat3, b: Mat3): Mat3 {
  const [a0, a1, a2, a3, a4, a5, a6, a7, a8] = a;
  const [b0, b1, b2, b3, b4, b5, b6, b7, b8] = b;
  return [
    a0 * b0 + a1 * b3 + a2 * b6,
    a0 * b1 + a1 * b4 + a2 * b7,
    a0 * b2 + a1 * b5 + a2 * b8,
    a3 * b0 + a4 * b3 + a5 * b6,
    a3 * b1 + a4 * b4 + a5 * b7,
    a3 * b2 + a4 * b5 + a5 * b8,
    a6 * b0 + a7 * b3 + a8 * b6,
    a6 * b1 + a7 * b4 + a8 * b7,
    a6 * b2 + a7 * b5 + a8 * b8,
  ];
}

/**
 * Scale a homography so its last entry is 1. A homography means the same
 * thing at any scale; a fixed scale makes results comparable and keeps the
 * numbers in a friendly range. Left unchanged when the last entry is ~0.
 */
export function normalize(m: Mat3): Mat3 {
  const last = m[8];
  const largest = Math.max(...m.map(Math.abs));
  if (!Number.isFinite(last) || Math.abs(last) <= SINGULAR_TOLERANCE * largest) return m;
  return m.map((value) => value / last) as unknown as Mat3;
}

/** The inverse transform, or `null` when the matrix is singular. */
export function invert(m: Mat3): Mat3 | null {
  const [a, b, c, d, e, f, g, h, i] = m;
  // Cofactors of the first row; the determinant expands along it.
  const c00 = e * i - f * h;
  const c01 = f * g - d * i;
  const c02 = d * h - e * g;
  const det = a * c00 + b * c01 + c * c02;
  const largest = Math.max(...m.map(Math.abs));

  if (!Number.isFinite(det) || largest === 0) return null;
  if (Math.abs(det) <= SINGULAR_TOLERANCE * largest ** 3) return null;

  // Adjugate (transposed cofactor matrix) divided by the determinant.
  const adjugate: Mat3 = [
    c00,
    c * h - b * i,
    b * f - c * e,
    c01,
    a * i - c * g,
    c * d - a * f,
    c02,
    b * g - a * h,
    a * e - b * d,
  ];
  return normalize(adjugate.map((value) => value / det) as unknown as Mat3);
}

/**
 * Map a point. Returns `null` for a point the transform sends to infinity
 * (on the horizon line of the plane), which no convex placement produces for
 * points inside the board.
 */
export function transformPoint(m: Mat3, point: Point): Point | null {
  const w = m[6] * point.x + m[7] * point.y + m[8];
  const largest = Math.max(Math.abs(m[6] * point.x), Math.abs(m[7] * point.y), Math.abs(m[8]));
  if (!Number.isFinite(w) || Math.abs(w) <= SINGULAR_TOLERANCE * largest) return null;
  return {
    x: (m[0] * point.x + m[1] * point.y + m[2]) / w,
    y: (m[3] * point.x + m[4] * point.y + m[5]) / w,
  };
}

/**
 * The homography taking the unit square (0,0) (1,0) (1,1) (0,1) to the quad's
 * corners in order. Closed form from Heckbert, "Fundamentals of Texture Mapping
 * and Image Warping" (1989), §2.2.3: no linear solver, no iteration.
 *
 * Returns `null` when the corners are degenerate (three of them on one line).
 */
export function squareToQuad(quad: Quad): Mat3 | null {
  const [{ x: x0, y: y0 }, { x: x1, y: y1 }, { x: x2, y: y2 }, { x: x3, y: y3 }] = quad;
  const values = [x0, y0, x1, y1, x2, y2, x3, y3];
  if (!values.every(Number.isFinite)) return null;

  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const dy3 = y0 - y1 + y2 - y3;

  const det = dx1 * dy2 - dx2 * dy1;
  const scale = (Math.abs(dx1) + Math.abs(dx2)) * (Math.abs(dy1) + Math.abs(dy2));
  if (scale === 0 || Math.abs(det) <= SINGULAR_TOLERANCE * scale) return null;

  // For a parallelogram dx3 = dy3 = 0, so g = h = 0 and the map is affine.
  const g = (dx3 * dy2 - dx2 * dy3) / det;
  const h = (dx1 * dy3 - dx3 * dy1) / det;

  const matrix: Mat3 = [
    x1 - x0 + g * x1,
    x3 - x0 + h * x3,
    x0,
    y1 - y0 + g * y1,
    y3 - y0 + h * y3,
    y0,
    g,
    h,
    1,
  ];

  // Three collinear corners can slip past the check above when the fourth
  // corner sits exactly on the line too; the inverse catches every such case.
  return invert(matrix) ? matrix : null;
}

/** The homography taking `from`'s corners to `to`'s corners, in order. */
export function quadToQuad(from: Quad, to: Quad): Mat3 | null {
  const fromSquare = squareToQuad(from);
  const toSquare = squareToQuad(to);
  if (!fromSquare || !toSquare) return null;
  const squareFromQuad = invert(fromSquare);
  return squareFromQuad ? normalize(multiply(toSquare, squareFromQuad)) : null;
}

/**
 * The homography taking a `width` × `height` rectangle with its top-left
 * corner at the origin (design space) onto `quad` (photo space). Its inverse is
 * what the compositor's shader applies per pixel.
 */
export function rectToQuad(width: number, height: number, quad: Quad): Mat3 | null {
  if (!(width > 0) || !(height > 0) || !Number.isFinite(width) || !Number.isFinite(height)) {
    return null;
  }
  const toQuad = squareToQuad(quad);
  if (!toQuad) return null;
  const toUnitSquare: Mat3 = [1 / width, 0, 0, 0, 1 / height, 0, 0, 0, 1];
  return normalize(multiply(toQuad, toUnitSquare));
}

/**
 * Points and quadrilaterals in photo space (see docs/ARCHITECTURE.md#coordinate-systems).
 */

/** A point. In photo space both axes run 0..1, independent of photo resolution. */
export interface Point {
  x: number;
  y: number;
}

/** Four corners, always ordered top-left, top-right, bottom-right, bottom-left. */
export type Quad = readonly [Point, Point, Point, Point];

export type CornerIndex = 0 | 1 | 2 | 3;

/** Corner names in {@link Quad} order. */
export const CORNERS = ['topLeft', 'topRight', 'bottomRight', 'bottomLeft'] as const;
export type CornerName = (typeof CORNERS)[number];

export const CORNER_INDICES: readonly CornerIndex[] = [0, 1, 2, 3];

/** A new quad with each corner transformed. Never shares points with the input. */
export function mapQuad(quad: Quad, transform: (point: Point, index: CornerIndex) => Point): Quad {
  return [
    transform(quad[0], 0),
    transform(quad[1], 1),
    transform(quad[2], 2),
    transform(quad[3], 3),
  ];
}

/** A deep copy, so a stored quad never shares point objects with another one. */
export function copyQuad(quad: Quad): Quad {
  return mapQuad(quad, ({ x, y }) => ({ x, y }));
}

/** A copy of `quad` with one corner replaced. */
export function withCorner(quad: Quad, index: CornerIndex, point: Point): Quad {
  return mapQuad(quad, (current, i) => (i === index ? { x: point.x, y: point.y } : current));
}

/** True when every corner of `a` is within `tolerance` of the same corner of `b`. */
export function quadsEqual(a: Quad, b: Quad, tolerance = 1e-9): boolean {
  return CORNER_INDICES.every(
    (i) => Math.abs(a[i].x - b[i].x) <= tolerance && Math.abs(a[i].y - b[i].y) <= tolerance,
  );
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** The point a fraction `t` of the way from `a` to `b`. */
export function lerpPoint(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

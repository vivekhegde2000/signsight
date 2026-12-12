/**
 * The real shape (width ÷ height) of a rectangular board, estimated from the
 * four corners the user marked on a photo (P1-03: used when no real size is
 * entered).
 *
 * Measuring the marked outline directly is wrong whenever the photo was taken
 * at an angle: a board seen from the side looks narrower than it is. Instead
 * this undoes the perspective, following Zhang & He, "Whiteboard scanning and
 * image enhancement" (Digital Signal Processing 17, 2007), §3:
 *
 * 1. Treat the corners as the image of a rectangle seen by a pinhole camera
 *    whose principal point is the photo centre (true for phone photos that
 *    were not cropped off-centre) with square pixels.
 * 2. Recover the camera's focal length from the two vanishing points of the
 *    board's edges.
 * 3. Measure the board's two sides in camera space and divide.
 *
 * When the focal length cannot be recovered (the photo was taken square-on
 * to one pair of edges, so they do not converge) or comes out implausible
 * (the corners are imprecise), a typical phone camera is assumed instead.
 * The result degrades gracefully: for a board photographed straight on, the
 * focal length does not matter at all.
 */
import type { Quad } from './point';
import { isValidQuad } from './quad';

type Vec3 = readonly [number, number, number];

/**
 * Focal length of a phone's main camera (about 26 mm, 35 mm-equivalent), as a
 * fraction of the image diagonal.
 */
export const TYPICAL_FOCAL_LENGTH = 0.6;

/**
 * Focal lengths outside this range (fractions of the diagonal: roughly a
 * 127° fisheye to a 14° telephoto) are treated as measurement noise.
 */
const PLAUSIBLE_FOCAL_LENGTH = { min: 0.25, max: 4 } as const;

/**
 * How much to trust a measured focal length. It is only well defined when
 * both pairs of edges clearly converge; the product of the two sides' tilts
 * out of the photo plane measures that, and equals |cos| of the angle between
 * the sides' projected directions. Below `none` the measurement is mostly
 * noise; above `full` it is used as is; in between the two are blended, so the
 * estimate changes smoothly while a corner is dragged.
 */
const FOCAL_TRUST = { none: 0.03, full: 0.1 } as const;

function smoothstep(value: number, edge0: number, edge1: number): number {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/**
 * Estimated width ÷ height of the real board, or `null` when the corners do
 * not describe a valid placement.
 *
 * @param quad The marked corners in photo space.
 * @param photoAspect The photo's width ÷ height.
 */
export function estimateAspect(quad: Quad, photoAspect: number): number | null {
  if (!Number.isFinite(photoAspect) || photoAspect <= 0) return null;
  if (!isValidQuad(quad, photoAspect)) return null;

  // Homogeneous image coordinates, centred on the principal point, in units of
  // the photo's height (so pixels are square).
  const toImage = ({ x, y }: { x: number; y: number }): Vec3 => [
    (x - 0.5) * photoAspect,
    y - 0.5,
    1,
  ];
  const [topLeft, topRight, bottomRight, bottomLeft] = quad;
  // The paper's naming: m1 (0,0), m2 (w,0), m3 (0,h), m4 (w,h).
  const m1 = toImage(topLeft);
  const m2 = toImage(topRight);
  const m3 = toImage(bottomLeft);
  const m4 = toImage(bottomRight);

  // Relative depths of the corners: k2 = λ2 / λ1 and k3 = λ3 / λ1, from the
  // fact that the four 3-D corners form a parallelogram.
  const m1xm4 = cross(m1, m4);
  const k2Denominator = dot(cross(m2, m4), m3);
  const k3Denominator = dot(cross(m3, m4), m2);
  if (k2Denominator === 0 || k3Denominator === 0) return null;
  const k2 = dot(m1xm4, m3) / k2Denominator;
  const k3 = dot(m1xm4, m2) / k3Denominator;

  // The board's two edge directions, projected: n2 ∝ A·(width side), n3 ∝ A·(height side).
  const n2: Vec3 = [k2 * m2[0] - m1[0], k2 * m2[1] - m1[1], k2 * m2[2] - m1[2]];
  const n3: Vec3 = [k3 * m3[0] - m1[0], k3 * m3[1] - m1[1], k3 * m3[2] - m1[2]];

  const diagonal = Math.hypot(photoAspect, 1);
  const typical = TYPICAL_FOCAL_LENGTH * diagonal;
  let focal = typical;

  // The two sides are perpendicular in 3-D, which fixes the focal length
  // (paper, eq. 11, with the principal point at the origin).
  const depthProduct = n2[2] * n3[2];
  const planarDot = n2[0] * n3[0] + n2[1] * n3[1];
  const planarLengths = Math.hypot(n2[0], n2[1]) * Math.hypot(n3[0], n3[1]);
  if (depthProduct !== 0 && planarLengths > 0) {
    const measured = Math.sqrt(-planarDot / depthProduct);
    const trust = smoothstep(
      Math.abs(planarDot) / planarLengths,
      FOCAL_TRUST.none,
      FOCAL_TRUST.full,
    );
    if (
      trust > 0 &&
      Number.isFinite(measured) &&
      measured >= PLAUSIBLE_FOCAL_LENGTH.min * diagonal &&
      measured <= PLAUSIBLE_FOCAL_LENGTH.max * diagonal
    ) {
      // Blend on a log scale: focal lengths combine multiplicatively.
      focal = Math.exp(Math.log(typical) + trust * (Math.log(measured) - Math.log(typical)));
    }
  }

  // Lengths of the sides in camera space (paper, eq. 20): |A⁻¹ n|.
  const focalSquared = focal * focal;
  const sideLengthSquared = (n: Vec3) => (n[0] * n[0] + n[1] * n[1]) / focalSquared + n[2] * n[2];
  const aspect = Math.sqrt(sideLengthSquared(n2) / sideLengthSquared(n3));

  return Number.isFinite(aspect) && aspect > 0 ? aspect : null;
}

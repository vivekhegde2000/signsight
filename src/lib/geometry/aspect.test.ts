import { describe, expect, it } from 'vitest';

import { estimateAspect, TYPICAL_FOCAL_LENGTH } from './aspect';
import type { Quad } from './point';

/**
 * Photograph a flat rectangular board with a virtual pinhole camera, and
 * return its corners in photo space: the input a user produces by marking
 * the corners perfectly.
 */
interface Shot {
  /** Board size in metres. */
  board: { width: number; height: number };
  /** Rotation of the board relative to the camera, in degrees. */
  yaw?: number;
  pitch?: number;
  roll?: number;
  /** Board centre in metres from the camera: across, down and ahead. */
  across?: number;
  down?: number;
  ahead?: number;
  /** Focal length as a fraction of the photo diagonal. */
  focal?: number;
  /** Photo width ÷ height. */
  photoAspect?: number;
}

function photograph(shot: Shot): Quad {
  const { width, height } = shot.board;
  const photoAspect = shot.photoAspect ?? 4 / 3;
  const focal = (shot.focal ?? TYPICAL_FOCAL_LENGTH) * Math.hypot(photoAspect, 1);
  const radians = (degrees = 0) => (degrees * Math.PI) / 180;
  const [yaw, pitch, roll] = [radians(shot.yaw), radians(shot.pitch), radians(shot.roll)];

  const rotate = ([x, y, z]: [number, number, number]): [number, number, number] => {
    // Roll (about the view axis), then pitch (about x), then yaw (about y).
    const x1 = x * Math.cos(roll) - y * Math.sin(roll);
    const y1 = x * Math.sin(roll) + y * Math.cos(roll);
    const y2 = y1 * Math.cos(pitch) - z * Math.sin(pitch);
    const z2 = y1 * Math.sin(pitch) + z * Math.cos(pitch);
    const x3 = x1 * Math.cos(yaw) + z2 * Math.sin(yaw);
    const z3 = -x1 * Math.sin(yaw) + z2 * Math.cos(yaw);
    return [x3, y2, z3];
  };

  const corners: [number, number][] = [
    [-width / 2, -height / 2],
    [width / 2, -height / 2],
    [width / 2, height / 2],
    [-width / 2, height / 2],
  ];

  return corners.map(([x, y]) => {
    const [rx, ry, rz] = rotate([x, y, 0]);
    const [cx, cy, cz] = [rx + (shot.across ?? 0), ry + (shot.down ?? 0), rz + (shot.ahead ?? 6)];
    return { x: (focal * cx) / cz / photoAspect + 0.5, y: (focal * cy) / cz + 0.5 };
  }) as unknown as Quad;
}

/** What measuring the marked outline directly would give. */
function naiveAspect(quad: Quad, photoAspect: number): number {
  const length = (a: Quad[number], b: Quad[number]) =>
    Math.hypot((b.x - a.x) * photoAspect, b.y - a.y);
  const width = (length(quad[0], quad[1]) + length(quad[3], quad[2])) / 2;
  const height = (length(quad[0], quad[3]) + length(quad[1], quad[2])) / 2;
  return width / height;
}

const SHOP_BOARD = { width: 2.4, height: 0.75 }; // 8 ft × 2.5 ft: 3.2 : 1

describe('estimateAspect', () => {
  it('reads the shape of a board photographed straight on', () => {
    const quad = photograph({ board: SHOP_BOARD });
    expect(estimateAspect(quad, 4 / 3)).toBeCloseTo(3.2, 9);
  });

  it.each<[string, Shot]>([
    ['from the side (one vanishing point)', { board: SHOP_BOARD, yaw: 35 }],
    ['from below (one vanishing point)', { board: SHOP_BOARD, pitch: -25, down: -1.5 }],
    ['from the side with the phone slightly tilted', { board: SHOP_BOARD, yaw: -30, roll: 4 }],
  ])('undoes the perspective of a board seen %s', (_, shot) => {
    const quad = photograph(shot);
    expect(estimateAspect(quad, 4 / 3)).toBeCloseTo(3.2, 6);
  });

  it.each<[string, Shot]>([
    ['a typical phone camera', { board: SHOP_BOARD, yaw: 28, pitch: -18 }],
    ['a wide lens', { board: SHOP_BOARD, yaw: 25, pitch: 14, focal: 0.4 }],
    ['a zoomed-in photo', { board: SHOP_BOARD, yaw: -32, pitch: -20, focal: 1.4, ahead: 14 }],
    [
      'an off-centre board',
      { board: SHOP_BOARD, yaw: 30, pitch: -15, across: -1.2, down: -0.8, focal: 0.8 },
    ],
    ['a portrait photo', { board: SHOP_BOARD, yaw: 22, pitch: 20, photoAspect: 3 / 4, ahead: 8 }],
  ])('finds the focal length itself when both pairs of edges converge: %s', (_, shot) => {
    const quad = photograph(shot);
    expect(estimateAspect(quad, shot.photoAspect ?? 4 / 3)).toBeCloseTo(3.2, 6);
  });

  it('works for a tall board as well as a wide one', () => {
    const quad = photograph({ board: { width: 0.6, height: 1.8 }, yaw: 25, pitch: 15, ahead: 5 });
    expect(estimateAspect(quad, 4 / 3)).toBeCloseTo(1 / 3, 6);
  });

  it('is far more accurate than measuring the outline on the photo', () => {
    const quad = photograph({ board: SHOP_BOARD, yaw: 50, pitch: -20, ahead: 5 });
    const naive = naiveAspect(quad, 4 / 3);
    const estimate = estimateAspect(quad, 4 / 3) ?? 0;

    expect(Math.abs(naive - 3.2) / 3.2).toBeGreaterThan(0.25);
    expect(Math.abs(estimate - 3.2) / 3.2).toBeLessThan(0.001);
  });

  it('stays close when the camera differs from a typical one and only one pair of edges converges', () => {
    for (const focal of [0.45, 0.9]) {
      const quad = photograph({ board: SHOP_BOARD, yaw: 35, focal });
      const estimate = estimateAspect(quad, 4 / 3) ?? 0;
      // Only a typical camera can be assumed here; the error stays modest.
      expect(Math.abs(estimate - 3.2) / 3.2).toBeLessThan(0.15);
      expect(Math.abs(estimate - 3.2)).toBeLessThan(Math.abs(naiveAspect(quad, 4 / 3) - 3.2));
    }
  });

  it('tolerates imprecise corners without jumping wildly', () => {
    const quad = photograph({ board: SHOP_BOARD });
    // A nearly square-on photo, with each corner a few pixels off.
    const nudged: Quad = [
      { x: quad[0].x + 0.002, y: quad[0].y - 0.001 },
      { x: quad[1].x - 0.001, y: quad[1].y + 0.002 },
      { x: quad[2].x + 0.001, y: quad[2].y + 0.001 },
      { x: quad[3].x - 0.002, y: quad[3].y },
    ];
    const estimate = estimateAspect(nudged, 4 / 3) ?? 0;
    expect(Math.abs(estimate - 3.2) / 3.2).toBeLessThan(0.05);
  });

  it('changes smoothly while a corner is dragged, with no sudden jumps', () => {
    // Drag the bottom-right corner of a square-on board through the region
    // where the edges start to converge and the focal length becomes measurable.
    const start = photograph({ board: SHOP_BOARD, yaw: 4, pitch: 3 });
    let previous = estimateAspect(start, 4 / 3) ?? 0;
    for (let step = 1; step <= 200; step += 1) {
      const quad: Quad = [
        start[0],
        start[1],
        { x: start[2].x - step * 0.0004, y: start[2].y + step * 0.0003 },
        start[3],
      ];
      const estimate = estimateAspect(quad, 4 / 3) ?? 0;
      expect(Math.abs(estimate - previous) / previous).toBeLessThan(0.01);
      previous = estimate;
    }
  });

  it('returns null for an invalid placement or photo', () => {
    const quad = photograph({ board: SHOP_BOARD });
    const bowTie: Quad = [quad[0], quad[1], quad[3], quad[2]];
    expect(estimateAspect(bowTie, 4 / 3)).toBeNull();
    expect(estimateAspect(quad, 0)).toBeNull();
    expect(estimateAspect(quad, Number.NaN)).toBeNull();
  });
});

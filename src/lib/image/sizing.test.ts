import { describe, expect, it } from 'vitest';

import { downscaleSteps, fitWithin } from './sizing';

describe('fitWithin', () => {
  it('leaves an image alone when it already fits', () => {
    expect(fitWithin({ width: 3000, height: 2000 }, 4096)).toEqual({ width: 3000, height: 2000 });
    expect(fitWithin({ width: 4096, height: 4096 }, 4096)).toEqual({ width: 4096, height: 4096 });
  });

  it('never enlarges', () => {
    expect(fitWithin({ width: 320, height: 240 }, 4096)).toEqual({ width: 320, height: 240 });
  });

  it('scales a landscape photo by its width', () => {
    // A 48 MP phone photo.
    expect(fitWithin({ width: 8000, height: 6000 }, 4096)).toEqual({ width: 4096, height: 3072 });
  });

  it('scales a portrait photo by its height', () => {
    expect(fitWithin({ width: 3000, height: 4000 }, 640)).toEqual({ width: 480, height: 640 });
  });

  it('keeps at least one pixel on the short edge of extreme panoramas', () => {
    expect(fitWithin({ width: 20000, height: 10 }, 640)).toEqual({ width: 640, height: 1 });
  });

  it.each([
    [{ width: 0, height: 100 }, 100],
    [{ width: 100, height: -1 }, 100],
    [{ width: 100, height: Number.NaN }, 100],
    [{ width: 100, height: 100 }, 0],
    [{ width: Number.POSITIVE_INFINITY, height: 100 }, 100],
  ])('rejects impossible sizes: %j within %d', (size, maxEdge) => {
    expect(() => fitWithin(size, maxEdge)).toThrow(RangeError);
  });
});

describe('downscaleSteps', () => {
  it('goes straight to the target when no scaling is needed', () => {
    const size = { width: 4000, height: 3000 };
    expect(downscaleSteps(size, size)).toEqual([size]);
  });

  it('goes straight to the target when it is at least half the source', () => {
    expect(downscaleSteps({ width: 4000, height: 3000 }, { width: 2100, height: 1575 })).toEqual([
      { width: 2100, height: 1575 },
    ]);
  });

  it('halves until the target is within reach, and always ends on the target', () => {
    const target = { width: 640, height: 480 };
    const steps = downscaleSteps({ width: 4096, height: 3072 }, target);

    expect(steps).toEqual([
      { width: 2048, height: 1536 },
      { width: 1024, height: 768 },
      { width: 640, height: 480 },
    ]);
    expect(steps.at(-1)).toEqual(target);
  });

  it('never shrinks by more than half in one step, and never below the target', () => {
    const source = { width: 12000, height: 9000 };
    const target = { width: 640, height: 480 };
    let previous = source;

    for (const step of downscaleSteps(source, target)) {
      expect(step.width).toBeGreaterThanOrEqual(target.width);
      expect(step.height).toBeGreaterThanOrEqual(target.height);
      expect(step.width).toBeGreaterThanOrEqual(previous.width / 2 - 1);
      expect(step.width).toBeLessThanOrEqual(previous.width);
      previous = step;
    }
  });

  it('handles odd sizes without losing a pixel row', () => {
    expect(downscaleSteps({ width: 1001, height: 999 }, { width: 100, height: 100 })).toEqual([
      { width: 501, height: 500 },
      { width: 251, height: 250 },
      { width: 126, height: 125 },
      { width: 100, height: 100 },
    ]);
  });
});

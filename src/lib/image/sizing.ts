/** Pure size calculations for the photo pipeline. */

export interface Size {
  width: number;
  height: number;
}

/**
 * The largest size with the same proportions whose longer edge is at most
 * `maxEdge`. Never enlarges. Results are whole pixels, at least 1 × 1.
 */
export function fitWithin(size: Size, maxEdge: number): Size {
  assertPositive(size.width, 'width');
  assertPositive(size.height, 'height');
  assertPositive(maxEdge, 'maxEdge');

  const longest = Math.max(size.width, size.height);
  const scale = Math.min(1, maxEdge / longest);
  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  };
}

/**
 * Intermediate sizes for a high-quality downscale. Shrinking by more than half
 * in a single canvas draw skips pixels and looks jagged, so we halve repeatedly
 * until the target is within reach. The last entry is always `target`.
 */
export function downscaleSteps(source: Size, target: Size): Size[] {
  const steps: Size[] = [];
  let current = source;
  while (current.width / 2 > target.width && current.height / 2 > target.height) {
    current = {
      width: Math.max(target.width, Math.ceil(current.width / 2)),
      height: Math.max(target.height, Math.ceil(current.height / 2)),
    };
    steps.push(current);
  }
  steps.push(target);
  return steps;
}

function assertPositive(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive number, got ${String(value)}`);
  }
}

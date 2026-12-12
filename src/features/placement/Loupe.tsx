import { useLayoutEffect, useRef } from 'react';

import type { CornerIndex, Quad } from '@/lib/geometry/point';
import { cn } from '@/lib/cn';

/** Magnification relative to the photo as shown on screen. */
const LOUPE_ZOOM = 3;

/** Loupe diameter in CSS pixels: about a third of the photo's width, within these limits. */
const MIN_SIZE = 96;
const MAX_SIZE = 152;

/** Gap between the loupe and the edge of the photo. */
const INSET = 10;

function loupeSize(stageWidth: number, stageHeight: number): number {
  return Math.round(Math.max(MIN_SIZE, Math.min(MAX_SIZE, stageWidth * 0.3, stageHeight * 0.55)));
}

interface LoupeProps {
  image: HTMLImageElement | null;
  corners: Quad;
  corner: CornerIndex;
  stageWidth: number;
  stageHeight: number;
}

/**
 * A magnifier for the corner being placed. On a phone the finger covers the
 * very spot it is moving; the loupe shows that spot, three times larger, in
 * the top corner on the other side of the photo, where the hand never is.
 *
 * Drawn on a canvas straight from the photo already on screen, so it costs no
 * extra memory and no extra decoding. Purely visual: the corner's position is
 * announced to screen readers separately.
 */
export function Loupe({ image, corners, corner, stageWidth, stageHeight }: LoupeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const point = corners[corner];
  const size = loupeSize(stageWidth, stageHeight);
  const side = point.x > 0.5 ? 'left' : 'right';

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !image?.complete || image.naturalWidth === 0 || stageWidth === 0) {
      return;
    }

    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const pixels = Math.round(size * ratio);
    if (canvas.width !== pixels || canvas.height !== pixels) {
      canvas.width = pixels;
      canvas.height = pixels;
    }

    const style = getComputedStyle(canvas);
    const colour = (name: string, fallback: string) =>
      style.getPropertyValue(name).trim() || fallback;
    const line = colour('--mark-line', '#f2a20f');
    const halo = colour('--mark-halo', 'rgb(24 18 12 / 0.72)');
    const ink = colour('--mark-ink', '#1e1a15');

    // Screen pixels of the shown photo per loupe pixel, then photo pixels.
    const scale = LOUPE_ZOOM * ratio;
    const photoPerScreen = image.naturalWidth / stageWidth;
    const sourceSize = (pixels / scale) * photoPerScreen;
    const sourceX = point.x * image.naturalWidth - sourceSize / 2;
    const sourceY = point.y * image.naturalHeight - sourceSize / 2;

    context.save();
    context.clearRect(0, 0, pixels, pixels);
    // Beyond the photo's edge: a dark field, so the edge itself is easy to see.
    context.fillStyle = ink;
    context.fillRect(0, 0, pixels, pixels);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    // Source rectangles reaching past the image are clipped by the browser,
    // with the destination clipped in proportion (HTML spec, drawImage).
    context.drawImage(image, sourceX, sourceY, sourceSize, sourceSize, 0, 0, pixels, pixels);

    // The outline, in loupe coordinates.
    const toLoupe = ({ x, y }: { x: number; y: number }) => ({
      x: pixels / 2 + (x - point.x) * stageWidth * scale,
      y: pixels / 2 + (y - point.y) * stageHeight * scale,
    });
    context.beginPath();
    corners.forEach((cornerPoint, index) => {
      const { x, y } = toLoupe(cornerPoint);
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
    context.lineJoin = 'round';
    context.strokeStyle = halo;
    context.lineWidth = 4 * ratio;
    context.stroke();
    context.strokeStyle = line;
    context.lineWidth = 2 * ratio;
    context.stroke();

    // Crosshair with an open centre, so the exact pixel stays visible.
    const centre = pixels / 2;
    const gap = 5 * ratio;
    const arm = 14 * ratio;
    const segments: [number, number, number, number][] = [
      [centre - gap - arm, centre, centre - gap, centre],
      [centre + gap, centre, centre + gap + arm, centre],
      [centre, centre - gap - arm, centre, centre - gap],
      [centre, centre + gap, centre, centre + gap + arm],
    ];
    context.lineCap = 'round';
    for (const [width, strokeStyle] of [
      [4 * ratio, halo],
      [2 * ratio, line],
    ] as const) {
      context.lineWidth = width;
      context.strokeStyle = strokeStyle;
      context.beginPath();
      for (const [x1, y1, x2, y2] of segments) {
        context.moveTo(x1, y1);
        context.lineTo(x2, y2);
      }
      context.stroke();
    }
    context.restore();
  }, [image, corners, point, size, stageWidth, stageHeight]);

  return (
    <div
      aria-hidden="true"
      data-testid="placement-loupe"
      data-side={side}
      className={cn(
        'pointer-events-none absolute z-30 overflow-hidden rounded-full',
        'border-[3px] border-(--mark-handle) shadow-[0_0_0_1.5px_var(--mark-ink),0_14px_28px_-10px_rgb(0_0_0/0.6)]',
        'motion-safe:animate-pop-in',
      )}
      style={{
        width: size,
        height: size,
        top: INSET,
        ...(side === 'left' ? { left: INSET } : { right: INSET }),
      }}
    >
      <canvas ref={canvasRef} className="block size-full" />
    </div>
  );
}

import {
  isWithinPixelLimit,
  MAX_PHOTO_EDGE,
  PhotoError,
  THUMBNAIL_EDGE,
} from '@/lib/image/photoFile';
import { downscaleSteps, fitWithin, type Size } from '@/lib/image/sizing';

/**
 * Turns a photo file into the two images we store: a working photo (longest
 * edge up to 4096 px) and a small thumbnail.
 *
 * - Orientation from the camera (EXIF) is applied, so pixels are upright.
 * - Re-encoding drops all metadata, including GPS location.
 * - Runs unchanged in a Web Worker (OffscreenCanvas) or on the main thread.
 */

export interface ProcessedImage {
  blob: Blob;
  width: number;
  height: number;
}

export interface ProcessedPhoto {
  photo: ProcessedImage;
  thumbnail: ProcessedImage;
  /** Size of the photo as the camera took it, after orientation. */
  original: Size;
}

const PHOTO_QUALITY = 0.9;
const THUMBNAIL_QUALITY = 0.82;
const OUTPUT_TYPE = 'image/jpeg';

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type AnyContext = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

/** Whether this thread can run the pipeline at all. */
export function canProcessPhotos(): boolean {
  return (
    typeof createImageBitmap === 'function' &&
    (typeof OffscreenCanvas === 'function' || typeof document !== 'undefined')
  );
}

function createCanvas({ width, height }: Size): { canvas: AnyCanvas; context: AnyContext } {
  // No alpha channel: photos are opaque, and it keeps transparent PNGs from turning black.
  // Each branch gets its own context so the types line up without a cast.
  let canvas: AnyCanvas;
  let context: AnyContext | null;
  if (typeof OffscreenCanvas === 'function') {
    const offscreen = new OffscreenCanvas(width, height);
    canvas = offscreen;
    context = offscreen.getContext('2d', { alpha: false });
  } else {
    const element = document.createElement('canvas');
    element.width = width;
    element.height = height;
    canvas = element;
    context = element.getContext('2d', { alpha: false });
  }
  if (!context) throw new PhotoError('encode-failed');
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  return { canvas, context };
}

function releaseCanvas(canvas: AnyCanvas): void {
  // Shrinking a canvas frees its pixel memory at once on memory-tight phones.
  canvas.width = 0;
  canvas.height = 0;
}

async function encode(canvas: AnyCanvas, quality: number): Promise<Blob> {
  let blob: Blob | null;
  if ('convertToBlob' in canvas) {
    blob = await canvas.convertToBlob({ type: OUTPUT_TYPE, quality });
  } else {
    blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, OUTPUT_TYPE, quality);
    });
  }
  if (!blob || blob.size === 0) throw new PhotoError('encode-failed');
  return blob;
}

/**
 * Draw `source` scaled down to `target`, halving in steps for a clean result.
 * Returns the final canvas; intermediate canvases are released.
 */
function drawScaled(source: CanvasImageSource, sourceSize: Size, target: Size): AnyCanvas {
  let current: { image: CanvasImageSource; size: Size; canvas?: AnyCanvas } = {
    image: source,
    size: sourceSize,
  };

  for (const step of downscaleSteps(sourceSize, target)) {
    const { canvas, context } = createCanvas(step);
    // White backing for images with transparency (logos saved as PNG, screenshots).
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, step.width, step.height);
    context.drawImage(current.image, 0, 0, step.width, step.height);
    if (current.canvas) releaseCanvas(current.canvas);
    current = { image: canvas, size: step, canvas };
  }

  // downscaleSteps always yields at least the target, so a canvas exists here.
  if (!current.canvas) throw new PhotoError('encode-failed');
  return current.canvas;
}

async function decode(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    // Some older engines reject the options argument; upright output is their default anyway.
  }
  try {
    return await createImageBitmap(file);
  } catch (error) {
    // Unsupported format for this browser (for example HEIC outside Safari) or a damaged file.
    throw new PhotoError('decode-failed', { cause: error });
  }
}

export async function processPhoto(file: Blob): Promise<ProcessedPhoto> {
  const bitmap = await decode(file);
  let photoCanvas: AnyCanvas | undefined;
  let thumbnailCanvas: AnyCanvas | undefined;

  try {
    const original: Size = { width: bitmap.width, height: bitmap.height };
    if (original.width === 0 || original.height === 0) throw new PhotoError('decode-failed');
    if (!isWithinPixelLimit(original.width, original.height)) {
      throw new PhotoError('image-too-large');
    }

    const photoSize = fitWithin(original, MAX_PHOTO_EDGE);
    photoCanvas = drawScaled(bitmap, original, photoSize);
    const photoBlob = await encode(photoCanvas, PHOTO_QUALITY);

    // The thumbnail is made from the working photo, which is already much smaller.
    const thumbnailSize = fitWithin(photoSize, THUMBNAIL_EDGE);
    thumbnailCanvas = drawScaled(photoCanvas, photoSize, thumbnailSize);
    const thumbnailBlob = await encode(thumbnailCanvas, THUMBNAIL_QUALITY);

    return {
      photo: { blob: photoBlob, ...photoSize },
      thumbnail: { blob: thumbnailBlob, ...thumbnailSize },
      original,
    };
  } catch (error) {
    if (error instanceof PhotoError) throw error;
    // Most often the browser refusing a huge canvas or running out of memory.
    throw new PhotoError('encode-failed', { cause: error });
  } finally {
    bitmap.close();
    if (photoCanvas) releaseCanvas(photoCanvas);
    if (thumbnailCanvas) releaseCanvas(thumbnailCanvas);
  }
}

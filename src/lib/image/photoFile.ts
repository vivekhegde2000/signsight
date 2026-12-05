/** Rules for the photos a user may add (P1-01). Pure, so they run anywhere. */

/** Longest edge of the stored working photo. Matches the compositor's texture cap. */
export const MAX_PHOTO_EDGE = 4096;

/** Longest edge of the small preview shown in the project list. */
export const THUMBNAIL_EDGE = 640;

/** Largest file we try to open. Phone photos are 2–12 MB; this leaves wide headroom. */
export const MAX_PHOTO_FILE_BYTES = 50 * 1024 * 1024;

/**
 * Largest decoded image we accept, in pixels (width × height). Decoding needs
 * about 4 bytes per pixel, so 120 MP is roughly 480 MB: beyond that a mid-range
 * phone runs out of memory.
 */
export const MAX_PHOTO_PIXELS = 120_000_000;

export const ACCEPTED_PHOTO_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  // Decoded only where the browser supports it (Safari today).
  'image/heic',
  'image/heif',
] as const;

const ACCEPTED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'] as const;

/** Value for `<input type="file" accept>`. */
export const PHOTO_ACCEPT_ATTRIBUTE = [
  ...ACCEPTED_PHOTO_TYPES,
  ...ACCEPTED_EXTENSIONS.map((extension) => `.${extension}`),
].join(',');

export const PHOTO_ERROR_CODES = [
  'unsupported-type',
  'empty-file',
  'file-too-large',
  'image-too-large',
  'decode-failed',
  'encode-failed',
  'storage-full',
  'unknown',
] as const;

export type PhotoErrorCode = (typeof PHOTO_ERROR_CODES)[number];

export function isPhotoErrorCode(value: unknown): value is PhotoErrorCode {
  return typeof value === 'string' && (PHOTO_ERROR_CODES as readonly string[]).includes(value);
}

/** An expected, user-explainable failure while adding a photo. */
export class PhotoError extends Error {
  readonly code: PhotoErrorCode;

  constructor(code: PhotoErrorCode, options?: ErrorOptions) {
    super(`Photo error: ${code}`, options);
    this.name = 'PhotoError';
    this.code = code;
  }
}

interface FileLike {
  name: string;
  type: string;
  size: number;
}

/**
 * Cheap checks before any decoding. Some platforms report an empty MIME type
 * (notably for HEIC), so the file extension is the fallback.
 */
export function validatePhotoFile(file: FileLike): PhotoErrorCode | null {
  if (file.size === 0) return 'empty-file';
  if (file.size > MAX_PHOTO_FILE_BYTES) return 'file-too-large';

  const type = file.type.toLowerCase();
  if (type !== '') {
    return (ACCEPTED_PHOTO_TYPES as readonly string[]).includes(type) ? null : 'unsupported-type';
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  return (ACCEPTED_EXTENSIONS as readonly string[]).includes(extension) ? null : 'unsupported-type';
}

/** Whether a decoded image is small enough to process safely. */
export function isWithinPixelLimit(width: number, height: number): boolean {
  return width * height <= MAX_PHOTO_PIXELS;
}

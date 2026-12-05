import { describe, expect, it } from 'vitest';

import {
  isPhotoErrorCode,
  isWithinPixelLimit,
  MAX_PHOTO_FILE_BYTES,
  MAX_PHOTO_PIXELS,
  PHOTO_ACCEPT_ATTRIBUTE,
  PHOTO_ERROR_CODES,
  PhotoError,
  validatePhotoFile,
} from './photoFile';

const MEGABYTE = 1024 * 1024;

describe('validatePhotoFile', () => {
  it.each([
    ['shop.jpg', 'image/jpeg'],
    ['shop.png', 'image/png'],
    ['shop.webp', 'image/webp'],
    ['IMG_0042.HEIC', 'image/heic'],
    ['shop.JPG', 'IMAGE/JPEG'],
  ])('accepts %s (%s)', (name, type) => {
    expect(validatePhotoFile({ name, type, size: 4 * MEGABYTE })).toBeNull();
  });

  it.each([
    ['price-list.pdf', 'application/pdf'],
    ['logo.svg', 'image/svg+xml'],
    ['clip.mp4', 'video/mp4'],
    ['anim.gif', 'image/gif'],
  ])('rejects %s (%s)', (name, type) => {
    expect(validatePhotoFile({ name, type, size: MEGABYTE })).toBe('unsupported-type');
  });

  it('falls back to the extension when the platform reports no type', () => {
    expect(validatePhotoFile({ name: 'IMG_0042.HEIC', type: '', size: MEGABYTE })).toBeNull();
    expect(validatePhotoFile({ name: 'shop.front.jpeg', type: '', size: MEGABYTE })).toBeNull();
    expect(validatePhotoFile({ name: 'notes.txt', type: '', size: MEGABYTE })).toBe(
      'unsupported-type',
    );
    expect(validatePhotoFile({ name: 'no-extension', type: '', size: MEGABYTE })).toBe(
      'unsupported-type',
    );
  });

  it('trusts the reported type over a misleading extension', () => {
    expect(validatePhotoFile({ name: 'shop.jpg', type: 'application/pdf', size: MEGABYTE })).toBe(
      'unsupported-type',
    );
  });

  it('rejects empty files', () => {
    expect(validatePhotoFile({ name: 'shop.jpg', type: 'image/jpeg', size: 0 })).toBe('empty-file');
  });

  it('accepts a file exactly at the size limit and rejects one byte more', () => {
    const file = { name: 'shop.jpg', type: 'image/jpeg' };
    expect(validatePhotoFile({ ...file, size: MAX_PHOTO_FILE_BYTES })).toBeNull();
    expect(validatePhotoFile({ ...file, size: MAX_PHOTO_FILE_BYTES + 1 })).toBe('file-too-large');
  });
});

describe('isWithinPixelLimit', () => {
  it('accepts phone photos, including 108 MP', () => {
    expect(isWithinPixelLimit(4000, 3000)).toBe(true);
    expect(isWithinPixelLimit(12000, 9000)).toBe(true);
  });

  it('rejects images beyond the limit', () => {
    expect(isWithinPixelLimit(MAX_PHOTO_PIXELS, 1)).toBe(true);
    expect(isWithinPixelLimit(MAX_PHOTO_PIXELS + 1, 1)).toBe(false);
    expect(isWithinPixelLimit(20000, 20000)).toBe(false);
  });
});

describe('PhotoError', () => {
  it('carries a code and keeps the cause', () => {
    const cause = new Error('boom');
    const error = new PhotoError('decode-failed', { cause });

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('PhotoError');
    expect(error.code).toBe('decode-failed');
    expect(error.cause).toBe(cause);
  });
});

describe('isPhotoErrorCode', () => {
  it('recognises every code and nothing else', () => {
    for (const code of PHOTO_ERROR_CODES) expect(isPhotoErrorCode(code)).toBe(true);
    expect(isPhotoErrorCode('unsupported')).toBe(false);
    expect(isPhotoErrorCode(42)).toBe(false);
    expect(isPhotoErrorCode(undefined)).toBe(false);
  });
});

describe('PHOTO_ACCEPT_ATTRIBUTE', () => {
  it('lists both MIME types and extensions, for platforms that honour only one', () => {
    const entries = PHOTO_ACCEPT_ATTRIBUTE.split(',');
    expect(entries).toContain('image/jpeg');
    expect(entries).toContain('.heic');
    expect(entries).not.toContain('image/*');
  });
});

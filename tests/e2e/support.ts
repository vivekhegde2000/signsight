import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page } from '@playwright/test';

/** Collect console errors and CSP violations so any of them fails the test. */
export function trackPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/**
 * Wait until fonts are loaded and every finite animation or transition has
 * finished, so checks never read a half-way state (for example text colour and
 * background part-way through a theme change). Endless animations are ignored.
 */
export async function waitForVisualsToSettle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (let pass = 0; pass < 10; pass += 1) {
      const running = document.getAnimations().filter((animation) => {
        const end = animation.effect?.getComputedTiming().endTime;
        return animation.playState === 'running' && Number.isFinite(Number(end));
      });
      if (running.length === 0) return;
      await Promise.allSettled(running.map((animation) => animation.finished));
    }
  });
}

export async function expectNoAccessibilityViolations(page: Page): Promise<void> {
  await waitForVisualsToSettle(page);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
    .analyze();
  const summary = results.violations.map(
    (v) => `${v.id} (${v.impact ?? 'n/a'}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
  expect(summary).toEqual([]);
}

// ── Photos ───────────────────────────────────────────────────────────────────

export interface TestPhoto {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

interface PhotoOptions {
  width: number;
  height: number;
  /** Left half and right half colours, to tell which way up the result is. */
  left?: string;
  right?: string;
  /** Camera-like noise, so the file has a realistic size. Slower for big photos. */
  noise?: boolean;
}

/**
 * Make a JPEG in the browser under test (so the repository needs no large
 * binary fixtures). The page must already be on the app.
 */
export async function makePhoto(page: Page, options: PhotoOptions): Promise<TestPhoto> {
  const base64 = await page.evaluate(
    async ({ width, height, left, right, noise }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('2D canvas is not available');

      context.fillStyle = left;
      context.fillRect(0, 0, width / 2, height);
      context.fillStyle = right;
      context.fillRect(width / 2, 0, width / 2, height);

      if (noise) {
        const pixels = context.getImageData(0, 0, width, height);
        for (let i = 0; i < pixels.data.length; i += 4) {
          const shift = (Math.random() - 0.5) * 16;
          pixels.data[i] = (pixels.data[i] ?? 0) + shift;
          pixels.data[i + 1] = (pixels.data[i + 1] ?? 0) + shift;
          pixels.data[i + 2] = (pixels.data[i + 2] ?? 0) + shift;
        }
        context.putImageData(pixels, 0, 0);
      }

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/jpeg', 0.9);
      });
      if (!blob) throw new Error('JPEG encoding failed');

      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binary = '';
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      return btoa(binary);
    },
    {
      width: options.width,
      height: options.height,
      left: options.left ?? '#c9b28a',
      right: options.right ?? '#7d8790',
      noise: options.noise ?? false,
    },
  );
  return { name: 'shop.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(base64, 'base64') };
}

/**
 * Add camera metadata to a JPEG: an EXIF block holding only the orientation
 * tag (1 = upright, 6 = the phone was held upright in portrait, and so on).
 */
export function withExifOrientation(photo: TestPhoto, orientation: number): TestPhoto {
  const tiff = Buffer.from([
    0x4d,
    0x4d,
    0x00,
    0x2a, // big-endian TIFF
    0x00,
    0x00,
    0x00,
    0x08, // first directory starts at byte 8
    0x00,
    0x01, // one entry
    0x01,
    0x12, // tag: Orientation
    0x00,
    0x03, // type: SHORT
    0x00,
    0x00,
    0x00,
    0x01, // count: 1
    0x00,
    orientation,
    0x00,
    0x00, // value
    0x00,
    0x00,
    0x00,
    0x00, // no further directories
  ]);
  const payload = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const length = payload.length + 2;
  const marker = Buffer.from([0xff, 0xe1, length >> 8, length & 0xff]);
  // Insert straight after the JPEG start marker (FF D8).
  return {
    ...photo,
    buffer: Buffer.concat([photo.buffer.subarray(0, 2), marker, payload, photo.buffer.subarray(2)]),
  };
}

// ── Flow ─────────────────────────────────────────────────────────────────────

/**
 * Create a board from the home screen (introduction or list) and wait for its
 * workspace. Optionally rename it and wait for the auto-save.
 */
export async function createBoard(page: Page, photo: TestPhoto, name?: string): Promise<void> {
  const start = page
    .getByRole('button', { name: 'Start with a photo' })
    .or(page.getByRole('button', { name: 'New board' }));
  await start.click();
  await page.getByTestId('photo-input').setInputFiles(photo);

  const nameField = page.getByRole('textbox', { name: 'Board name' });
  await expect(nameField).toBeVisible({ timeout: 30_000 });
  if (name !== undefined) {
    await nameField.fill(name);
    await nameField.blur();
  }
  await expectSaved(page);
}

export async function expectSaved(page: Page): Promise<void> {
  await expect(page.locator('[data-save-status]')).toHaveAttribute('data-save-status', 'saved');
}

// ── Storage ──────────────────────────────────────────────────────────────────

export interface StoredBlobInfo {
  kind: string;
  type: string;
  size: number;
  width: number;
  height: number;
  hasExif: boolean;
}

/** Read every record of one table straight from the browser's IndexedDB. */
async function readTable<T>(page: Page, table: string): Promise<T[]> {
  return page.evaluate(async (tableName) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('signsight');
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        reject(new Error('Could not open the database'));
      };
    });
    try {
      return await new Promise<T[]>((resolve, reject) => {
        const request = database.transaction(tableName).objectStore(tableName).getAll();
        request.onsuccess = () => {
          resolve(request.result as T[]);
        };
        request.onerror = () => {
          reject(new Error(`Could not read ${tableName}`));
        };
      });
    } finally {
      database.close();
    }
  }, table);
}

export async function storedBlobs(page: Page): Promise<StoredBlobInfo[]> {
  return page.evaluate(async () => {
    interface StoredRecord {
      kind: string;
      bytes: ArrayBuffer;
      type: string;
      width: number;
      height: number;
    }

    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('signsight');
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        reject(new Error('Could not open the database'));
      };
    });
    try {
      const records = await new Promise<StoredRecord[]>((resolve, reject) => {
        const request = database.transaction('blobs').objectStore('blobs').getAll();
        request.onsuccess = () => {
          resolve(request.result as StoredRecord[]);
        };
        request.onerror = () => {
          reject(new Error('Could not read blobs'));
        };
      });
      return records.map((record) => ({
        kind: record.kind,
        type: record.type,
        size: record.bytes.byteLength,
        width: record.width,
        height: record.height,
        hasExif: new TextDecoder('latin1')
          .decode(new Uint8Array(record.bytes, 0, Math.min(record.bytes.byteLength, 65_536)))
          .includes('Exif'),
      }));
    } finally {
      database.close();
    }
  });
}

export function storedProjects(page: Page): Promise<{ id: string; name: string }[]> {
  return readTable(page, 'projects');
}

export interface StoredBoard {
  corners: { x: number; y: number }[];
  realSize?: { width: number; height: number; unit: string };
  variants: { aspect: number }[];
}

/** The first board of the only stored project. */
export async function storedBoard(page: Page): Promise<StoredBoard> {
  const projects = await readTable<{ boards: StoredBoard[] }>(page, 'projects');
  const board = projects[0]?.boards[0];
  if (projects.length !== 1 || !board) throw new Error('expected exactly one project with a board');
  return board;
}

// ── Pointer ──────────────────────────────────────────────────────────────────

export interface ScreenPoint {
  x: number;
  y: number;
}

export async function centreOf(locator: Locator): Promise<ScreenPoint> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('element is not visible');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** A point on the photo, from photo-space coordinates (0..1). */
export async function photoPoint(photo: Locator, x: number, y: number): Promise<ScreenPoint> {
  const box = await photo.boundingBox();
  if (!box) throw new Error('photo is not visible');
  return { x: box.x + x * box.width, y: box.y + y * box.height };
}

/** Press, move in small steps, optionally check something mid-drag, then release. */
export async function mouseDrag(
  page: Page,
  from: ScreenPoint,
  to: ScreenPoint,
  { whileHeld }: { whileHeld?: () => Promise<void> } = {},
): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 12 });
  await whileHeld?.();
  await page.mouse.up();
}

/** A real one-finger touch drag (Chromium only: sent through the DevTools protocol). */
export async function touchDrag(page: Page, from: ScreenPoint, to: ScreenPoint): Promise<void> {
  const client = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', point?: ScreenPoint) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: point ? [{ x: point.x, y: point.y }] : [],
    });
  await touch('touchStart', from);
  for (let step = 1; step <= 12; step += 1) {
    await touch('touchMove', {
      x: from.x + ((to.x - from.x) * step) / 12,
      y: from.y + ((to.y - from.y) * step) / 12,
    });
  }
  await touch('touchEnd');
  await client.detach();
}

export function storedSettings(page: Page): Promise<{ key: string; value: unknown }[]> {
  return readTable(page, 'settings');
}

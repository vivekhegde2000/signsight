import { expect, test, type Page } from '@playwright/test';

import {
  centreOf,
  createBoard,
  expectNoAccessibilityViolations,
  expectSaved,
  makePhoto,
  mouseDrag,
  photoPoint,
  storedBoard,
  touchDrag,
  trackPageErrors,
} from './support';

const DEFAULT_CORNERS = [
  { x: 0.2, y: 0.22 },
  { x: 0.8, y: 0.22 },
  { x: 0.8, y: 0.42 },
  { x: 0.2, y: 0.42 },
];

/** Open a new board on a 640 × 480 photo: sand on the left half, slate on the right. */
async function openBoard(page: Page) {
  await page.goto('/');
  await createBoard(
    page,
    await makePhoto(page, { width: 640, height: 480, left: '#c9b28a', right: '#56606a' }),
  );
  const photo = page.getByRole('img', { name: /^Your photo for/ });
  await photo.scrollIntoViewIfNeeded();
  await expect(photo).toBeVisible();
  return {
    photo,
    corner: (name: string) => page.getByRole('button', { name, exact: true }),
  };
}

function expectCorner(actual: { x: number; y: number } | undefined, x: number, y: number): void {
  // Within a hundredth of the photo: about a pixel at phone size, more than precise enough.
  expect(actual?.x).toBeCloseTo(x, 2);
  expect(actual?.y).toBeCloseTo(y, 2);
}

test.describe('Placing the board on the photo', () => {
  test('drags a corner into place; it is saved and still there after a reload', async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    const { photo, corner } = await openBoard(page);
    const topLeft = corner('Top-left corner');
    const loupe = page.getByTestId('placement-loupe');

    await mouseDrag(page, await centreOf(topLeft), await photoPoint(photo, 0.1, 0.08), {
      whileHeld: async () => {
        // The magnifier appears on the far side from the corner while dragging.
        await expect(loupe).toBeVisible();
        await expect(loupe).toHaveAttribute('data-side', 'right');
      },
    });

    await expect(loupe).toBeHidden();
    await expectSaved(page);
    const { corners } = await storedBoard(page);
    expectCorner(corners[0], 0.1, 0.08);
    expect(corners.slice(1)).toEqual(DEFAULT_CORNERS.slice(1));

    const before = await centreOf(topLeft);
    await page.reload();
    await photo.scrollIntoViewIfNeeded();
    const after = await centreOf(corner('Top-left corner'));
    expect(after.x).toBeCloseTo(before.x, 0);
    expect(after.y).toBeCloseTo(before.y, 0);
    expect(errors).toEqual([]);
  });

  test('shows the photo magnified under the corner being dragged', async ({ page }) => {
    const { photo, corner } = await openBoard(page);
    const loupeCanvas = page.getByTestId('placement-loupe').locator('canvas');

    await mouseDrag(
      page,
      await centreOf(corner('Top-left corner')),
      await photoPoint(photo, 0.25, 0.3),
      {
        whileHeld: async () => {
          const sample = await loupeCanvas.evaluate((canvas: HTMLCanvasElement) => {
            const context = canvas.getContext('2d');
            if (!context) throw new Error('no 2D context');
            const ratio = canvas.width / canvas.clientWidth;
            const pixel = (dx: number, dy: number) =>
              Array.from(
                context.getImageData(
                  Math.round(canvas.width / 2 + dx * ratio),
                  Math.round(canvas.height / 2 + dy * ratio),
                  1,
                  1,
                ).data,
              );
            // The corner sits at the centre, where the outline's two edges meet.
            // Just inside the board, clear of the edges and the crosshair arms,
            // the loupe shows the photo itself.
            return { centre: pixel(0, 0), inside: pixel(12, 12) };
          });
          // Sand (#c9b28a = 201, 178, 138), allowing for JPEG and smoothing.
          expect(Math.abs((sample.inside[0] ?? 0) - 201)).toBeLessThan(24);
          expect(Math.abs((sample.inside[1] ?? 0) - 178)).toBeLessThan(24);
          expect(Math.abs((sample.inside[2] ?? 0) - 138)).toBeLessThan(24);
          // The outline is drawn through the corner in marigold (242, 162, 15).
          expect(sample.centre[0]).toBeGreaterThan(200);
          expect(sample.centre[2]).toBeLessThan(90);
        },
      },
    );
  });

  test('moves the whole board by dragging inside the outline', async ({ page }) => {
    const { photo } = await openBoard(page);

    await mouseDrag(page, await photoPoint(photo, 0.5, 0.32), await photoPoint(photo, 0.4, 0.62));

    await expectSaved(page);
    const { corners } = await storedBoard(page);
    DEFAULT_CORNERS.forEach((original, index) => {
      expectCorner(corners[index], original.x - 0.1, original.y + 0.3);
    });
  });

  test('cancels a drag with Escape', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Escape needs a hardware keyboard');
    const { photo, corner } = await openBoard(page);
    const topRight = corner('Top-right corner');
    const start = await centreOf(topRight);

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    const target = await photoPoint(photo, 0.95, 0.05);
    await page.mouse.move(target.x, target.y, { steps: 8 });
    await page.keyboard.press('Escape');
    await page.mouse.up();

    const after = await centreOf(topRight);
    expect(after.x).toBeCloseTo(start.x, 0);
    expect(after.y).toBeCloseTo(start.y, 0);
    await expectSaved(page);
    expect((await storedBoard(page)).corners).toEqual(DEFAULT_CORNERS);
  });

  test('never lets a corner fold the board over itself', async ({ page }) => {
    const { photo, corner } = await openBoard(page);

    // Drag the top-left corner far past the bottom-right one.
    await mouseDrag(
      page,
      await centreOf(corner('Top-left corner')),
      await photoPoint(photo, 0.97, 0.95),
    );

    await expectSaved(page);
    const [topLeft, topRight, bottomRight, bottomLeft] = (await storedBoard(page)).corners;
    // Still a proper outline: corners in order, every turn the same way.
    const points = [topLeft, topRight, bottomRight, bottomLeft].map((point) => {
      if (!point) throw new Error('missing corner');
      return point;
    });
    for (let i = 0; i < 4; i += 1) {
      const [a, b, c] = [points[i], points[(i + 1) % 4], points[(i + 2) % 4]];
      if (!a || !b || !c) throw new Error('unreachable');
      const turn = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      expect(turn).toBeGreaterThan(0);
    }
  });

  test('moves a corner with the arrow keys', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Arrow keys are a desktop requirement');
    const { corner } = await openBoard(page);
    const bottomLeft = corner('Bottom-left corner');
    const before = await centreOf(bottomLeft);

    await bottomLeft.focus();
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('ArrowDown');

    const after = await centreOf(bottomLeft);
    expect(after.x - before.x).toBeCloseTo(-20, 0);
    expect(after.y - before.y).toBeCloseTo(1, 0);
    await expect(page.getByTestId('placement-loupe')).toBeVisible();
    await expect(
      page.getByRole('status').filter({ hasText: 'Bottom-left corner:' }),
    ).toBeAttached();
  });

  test('drags a corner with a finger without scrolling the page', async ({
    page,
    browserName,
    isMobile,
  }) => {
    test.skip(
      !isMobile || browserName !== 'chromium',
      'Touch input is sent through Chromium’s DevTools',
    );
    const { photo, corner } = await openBoard(page);
    const scrollBefore = await page.evaluate(() => window.scrollY);

    await touchDrag(
      page,
      await centreOf(corner('Bottom-right corner')),
      await photoPoint(photo, 0.9, 0.6),
    );

    await expectSaved(page);
    expectCorner((await storedBoard(page)).corners[2], 0.9, 0.6);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
  });
});

test.describe('The board’s real size', () => {
  test('sets the design’s exact shape and labels the outline', async ({ page }) => {
    const { photo } = await openBoard(page);

    await page.getByRole('textbox', { name: 'Width' }).fill('8');
    await page.getByRole('textbox', { name: 'Height' }).fill('2.5');

    await expectSaved(page);
    await expect(page.getByText('8 × 2.5 ft')).toBeVisible();
    expect(await storedBoard(page)).toMatchObject({
      realSize: { width: 8, height: 2.5, unit: 'ft' },
      variants: [{ aspect: 3.2 }],
    });

    await page.reload();
    await expect(page.getByRole('textbox', { name: 'Width' })).toHaveValue('8');
    await expect(page.getByRole('radio', { name: 'ft (feet)' })).toBeChecked();
    await expect(photo).toBeVisible();
  });

  for (const theme of ['day', 'night'] as const) {
    test(`has no detectable accessibility violations by ${theme}, with a size error showing`, async ({
      page,
    }) => {
      test.slow();
      await page.emulateMedia({
        reducedMotion: 'reduce',
        colorScheme: theme === 'night' ? 'dark' : 'light',
      });
      await openBoard(page);
      await page.getByRole('textbox', { name: 'Width' }).fill('8');
      await page.getByRole('heading', { name: 'Mark where the board goes' }).click();
      await expect(page.getByRole('alert')).toContainText('Enter both the width and the height');

      await expectNoAccessibilityViolations(page);
    });
  }
});

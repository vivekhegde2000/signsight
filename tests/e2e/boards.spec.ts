import { expect, test, type Locator } from '@playwright/test';

import {
  createBoard,
  expectNoAccessibilityViolations,
  expectSaved,
  makePhoto,
  storedBlobs,
  storedProjects,
  storedSettings,
  trackPageErrors,
  withExifOrientation,
} from './support';

/** Natural pixel size of an <img>, once it has loaded. */
async function loadedSize(image: Locator): Promise<{ width: number; height: number }> {
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);
  return image.evaluate((img: HTMLImageElement) => ({
    width: img.naturalWidth,
    height: img.naturalHeight,
  }));
}

test.describe('Creating a board from a photo', () => {
  test('turns a 12 MP phone photo into a board that is still there after a reload', async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    await page.goto('/');
    const photo = await makePhoto(page, { width: 4000, height: 3000, noise: true });
    expect(photo.buffer.length).toBeGreaterThan(1_000_000); // a realistic file, not a toy

    await createBoard(page, photo);

    // The workspace opens with the photo at full working resolution.
    await expect(page).toHaveURL(/\/projects\/[0-9a-f-]{36}$/);
    await expect(page.getByRole('textbox', { name: 'Board name' })).toHaveValue('Untitled board');
    await expect(page.getByText(/^4,000 × 3,000 px/)).toBeVisible();
    const stage = page.getByRole('img', { name: 'Your photo for Untitled board' });
    expect(await loadedSize(stage)).toEqual({ width: 4000, height: 3000 });

    // Reload: everything comes back from the device, with no network involved.
    await page.reload();
    await expect(page.getByRole('textbox', { name: 'Board name' })).toHaveValue('Untitled board');
    expect(
      await loadedSize(page.getByRole('img', { name: 'Your photo for Untitled board' })),
    ).toEqual({ width: 4000, height: 3000 });

    // The home screen now lists the board, with a small thumbnail.
    await page.getByRole('link', { name: 'All boards' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Your boards' })).toBeVisible();
    await expect(page.getByText('1 board on this device')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Untitled board' })).toBeVisible();
    expect(await loadedSize(page.locator('li img').first())).toEqual({ width: 640, height: 480 });

    await page.reload();
    await expect(page.getByRole('link', { name: 'Untitled board' })).toBeVisible();

    // Stored as two JPEGs, and the browser was asked to keep them.
    const blobs = await storedBlobs(page);
    expect(blobs.map((blob) => blob.kind).sort()).toEqual(['photo', 'thumbnail']);
    expect(blobs.every((blob) => blob.type === 'image/jpeg')).toBe(true);
    expect((await storedSettings(page)).map((setting) => setting.key)).toContain(
      'storage.persistence',
    );

    expect(errors).toEqual([]);
  });

  test('scales a larger photo down to 4096 px on its long edge', async ({ page }) => {
    await page.goto('/');
    await createBoard(page, await makePhoto(page, { width: 5000, height: 3000 }));

    await expect(page.getByText(/^4,096 × 2,458 px/)).toBeVisible();
    const photo = (await storedBlobs(page)).find((blob) => blob.kind === 'photo');
    expect(photo).toMatchObject({ width: 4096, height: 2458 });
  });

  test('keeps a small photo at its own size', async ({ page }) => {
    await page.goto('/');
    await createBoard(page, await makePhoto(page, { width: 800, height: 600 }));

    await expect(page.getByText(/^800 × 600 px/)).toBeVisible();
    const blobs = await storedBlobs(page);
    expect(blobs.find((blob) => blob.kind === 'photo')).toMatchObject({ width: 800, height: 600 });
    expect(blobs.find((blob) => blob.kind === 'thumbnail')).toMatchObject({
      width: 640,
      height: 480,
    });
  });

  test('turns a photo taken in portrait the right way up and removes its metadata', async ({
    page,
  }) => {
    await page.goto('/');
    // As a phone held upright stores it: a landscape image plus "rotate me" metadata.
    const sideways = withExifOrientation(
      await makePhoto(page, { width: 400, height: 200, left: '#d00000', right: '#0000d0' }),
      6,
    );

    await createBoard(page, sideways);

    await expect(page.getByText(/^200 × 400 px/)).toBeVisible();
    const colours = await page
      .getByRole('img', { name: /^Your photo for/ })
      .evaluate(async (img: HTMLImageElement) => {
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('2D canvas is not available');
        context.drawImage(img, 0, 0);
        const at = (x: number, y: number) => Array.from(context.getImageData(x, y, 1, 1).data);
        return { top: at(100, 100), bottom: at(100, 300) };
      });
    // The stored left half (red) is the top of the upright picture.
    expect(colours.top[0]).toBeGreaterThan(150);
    expect(colours.top[2]).toBeLessThan(80);
    expect(colours.bottom[2]).toBeGreaterThan(150);
    expect(colours.bottom[0]).toBeLessThan(80);

    // Re-encoding drops camera metadata (which can include the GPS location).
    expect(sideways.buffer.includes('Exif')).toBe(true);
    const blobs = await storedBlobs(page);
    expect(blobs).toHaveLength(2);
    expect(blobs.some((blob) => blob.hasExif)).toBe(false);
  });

  test('explains a file that is not a photo, and recovers', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Start with a photo' }).click();
    const dialog = page.getByRole('dialog', { name: 'Start with a photo' });

    await page.getByTestId('photo-input').setInputFiles({
      name: 'price-list.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.7 not a photo'),
    });

    await expect(dialog.getByRole('alert')).toContainText('This file type is not supported');
    expect(await storedProjects(page)).toEqual([]);

    await page
      .getByTestId('photo-input')
      .setInputFiles(await makePhoto(page, { width: 640, height: 480 }));
    await expect(page.getByRole('textbox', { name: 'Board name' })).toBeVisible();
  });

  test('explains a damaged photo', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Start with a photo' }).click();

    await page.getByTestId('photo-input').setInputFiles({
      name: 'broken.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from('these bytes are not a JPEG image at all'),
    });

    await expect(page.getByRole('dialog').getByRole('alert')).toContainText(
      'This photo could not be opened',
    );
    expect(await storedProjects(page)).toEqual([]);
  });

  test('offers the camera on phones', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'The camera button is for touch devices');
    await page.goto('/');
    await page.getByRole('button', { name: 'Start with a photo' }).click();

    await expect(page.getByRole('button', { name: 'Take a photo' })).toBeVisible();
    await expect(page.getByTestId('camera-input')).toHaveAttribute('capture', 'environment');
  });
});

test.describe('Managing boards', () => {
  test('auto-saves a new name, which survives a reload', async ({ page }) => {
    await page.goto('/');
    await createBoard(page, await makePhoto(page, { width: 640, height: 480 }));
    const nameField = page.getByRole('textbox', { name: 'Board name' });

    await nameField.fill('ಶ್ರೀ ಗಣೇಶ ಸ್ಟೋರ್ಸ್');
    await expectSaved(page);
    await expect(page).toHaveTitle('ಶ್ರೀ ಗಣೇಶ ಸ್ಟೋರ್ಸ್ · SignSight');

    await page.reload();
    await expect(page.getByRole('textbox', { name: 'Board name' })).toHaveValue('ಶ್ರೀ ಗಣೇಶ ಸ್ಟೋರ್ಸ್');
  });

  test('renames, duplicates and deletes from the list', async ({ page }) => {
    const errors = trackPageErrors(page);
    await page.goto('/');
    await createBoard(page, await makePhoto(page, { width: 640, height: 480 }), 'Ganesh Stores');
    await page.getByRole('link', { name: 'All boards' }).click();

    // Rename
    await page.getByRole('button', { name: 'More actions for Ganesh Stores' }).click();
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    const renameDialog = page.getByRole('dialog', { name: 'Rename board' });
    await renameDialog.getByRole('textbox', { name: 'Board name' }).fill('Sri Ganesh Stores');
    await renameDialog.getByRole('button', { name: 'Save' }).click();
    await expect(renameDialog).toBeHidden();
    await expect(page.getByRole('link', { name: 'Sri Ganesh Stores' })).toBeVisible();

    // Duplicate: a second board with its own copy of the images
    await page.getByRole('button', { name: 'More actions for Sri Ganesh Stores' }).click();
    await page.getByRole('menuitem', { name: 'Duplicate' }).click();
    await expect(page.getByRole('link', { name: 'Sri Ganesh Stores (copy)' })).toBeVisible();
    await expect(page.getByText('2 boards on this device')).toBeVisible();
    await expect.poll(async () => (await storedBlobs(page)).length).toBe(4);
    for (const thumbnail of await page.locator('li img').all()) {
      await expect
        .poll(() => thumbnail.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBe(640);
    }

    // Delete the original: its images go, the copy is untouched
    await page
      .getByRole('button', { name: 'More actions for Sri Ganesh Stores', exact: true })
      .click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    const deleteDialog = page.getByRole('alertdialog', { name: 'Delete “Sri Ganesh Stores”?' });
    await deleteDialog.getByRole('button', { name: 'Delete board' }).click();
    await expect(deleteDialog).toBeHidden();
    await expect(page.getByRole('link', { name: 'Sri Ganesh Stores', exact: true })).toBeHidden();
    await expect(page.getByText('1 board on this device')).toBeVisible();
    await expect.poll(async () => (await storedBlobs(page)).length).toBe(2);

    await page.reload();
    await expect(page.getByRole('link', { name: 'Sri Ganesh Stores (copy)' })).toBeVisible();
    await expect(page.locator('li')).toHaveCount(1);

    // Open the copy: its photo is really there.
    await page.getByRole('link', { name: 'Sri Ganesh Stores (copy)' }).click();
    expect(await loadedSize(page.getByRole('img', { name: /^Your photo for/ }))).toEqual({
      width: 640,
      height: 480,
    });
    expect(errors).toEqual([]);
  });

  test('returns to the introduction when the last board is deleted', async ({ page }) => {
    await page.goto('/');
    await createBoard(page, await makePhoto(page, { width: 640, height: 480 }), 'Only board');
    await page.getByRole('link', { name: 'All boards' }).click();

    await page.getByRole('button', { name: 'More actions for Only board' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Delete board' }).click();

    await expect(page.getByRole('heading', { level: 1 })).toContainText('See your board');
    expect(await storedBlobs(page)).toEqual([]);
  });

  test('works with the keyboard alone, and keeps focus where the user expects', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Keyboard navigation is a desktop requirement');
    await page.goto('/');
    await createBoard(page, await makePhoto(page, { width: 640, height: 480 }), 'Keyboard Stores');
    await page.getByRole('link', { name: 'All boards' }).click();
    const menuButton = page.getByRole('button', { name: 'More actions for Keyboard Stores' });

    // Rename with the keyboard; focus returns to the menu button.
    await menuButton.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused();
    await page.keyboard.press('Enter');
    const field = page.getByRole('dialog').getByRole('textbox', { name: 'Board name' });
    await expect(field).toBeFocused();
    await page.keyboard.type('Keyboard Bakery');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('link', { name: 'Keyboard Bakery' })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'More actions for Keyboard Bakery' }),
    ).toBeFocused();

    // Escape closes the delete confirmation without deleting; Cancel has focus first.
    await page.keyboard.press('Enter');
    await page.keyboard.press('End');
    await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }),
    ).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('alertdialog')).toBeHidden();
    await expect(
      page.getByRole('button', { name: 'More actions for Keyboard Bakery' }),
    ).toBeFocused();
    await expect(page.getByRole('link', { name: 'Keyboard Bakery' })).toBeVisible();
  });

  test('explains a board link that is not on this device', async ({ page }) => {
    await page.goto('/projects/00000000-0000-4000-8000-000000000000');

    await expect(
      page.getByRole('heading', { level: 1, name: 'This board is not on this device' }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Back to your boards' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('See your board');
  });
});

test.describe('Accessibility of the board screens', () => {
  for (const theme of ['day', 'night'] as const) {
    test(`has no detectable violations by ${theme}`, async ({ page }) => {
      // Seven full-page scans in one test: give slower engines three times the usual limit.
      test.slow();
      await page.emulateMedia({
        reducedMotion: 'reduce',
        colorScheme: theme === 'night' ? 'dark' : 'light',
      });
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

      // Start with a photo
      await page.getByRole('button', { name: 'Start with a photo' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectNoAccessibilityViolations(page);
      await page.keyboard.press('Escape');

      // Workspace
      await createBoard(page, await makePhoto(page, { width: 640, height: 480 }), 'Axe Stores');
      await expectNoAccessibilityViolations(page);

      // List, menu and dialogs
      await page.getByRole('link', { name: 'All boards' }).click();
      await expect(page.getByRole('heading', { name: 'Your boards' })).toBeVisible();
      await expectNoAccessibilityViolations(page);

      await page.getByRole('button', { name: 'More actions for Axe Stores' }).click();
      await expect(page.getByRole('menu')).toBeVisible();
      await expectNoAccessibilityViolations(page);

      await page.getByRole('menuitem', { name: 'Rename' }).click();
      await expect(page.getByRole('dialog', { name: 'Rename board' })).toBeVisible();
      await expectNoAccessibilityViolations(page);
      await page.keyboard.press('Escape');

      await page.getByRole('button', { name: 'More actions for Axe Stores' }).click();
      await page.getByRole('menuitem', { name: 'Delete' }).click();
      await expect(page.getByRole('alertdialog')).toBeVisible();
      await expectNoAccessibilityViolations(page);
      await page.keyboard.press('Escape');

      // Board that is not on this device
      await page.goto('/projects/missing');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    });
  }
});

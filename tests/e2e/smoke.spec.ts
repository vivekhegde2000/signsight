import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** Collect console errors and CSP violations so any of them fails the test. */
function trackPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/**
 * Names of font families with at least one face actually downloaded and ready.
 * (`document.fonts.check()` alone also returns true when nothing matches, so it
 * cannot prove a font loaded.)
 */
async function loadedFontFamilies(page: Page): Promise<string[]> {
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() =>
    Array.from(document.fonts)
      .filter((face) => face.status === 'loaded')
      .map((face) => face.family.replace(/["']/g, '')),
  );
}

/**
 * Wait until fonts are loaded and every finite animation or transition has
 * finished, so checks never read a half-way state (for example text colour and
 * background part-way through a theme change). Endless animations are ignored.
 */
async function waitForVisualsToSettle(page: Page): Promise<void> {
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

async function expectNoAccessibilityViolations(page: Page): Promise<void> {
  await waitForVisualsToSettle(page);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
    .analyze();
  const summary = results.violations.map(
    (v) => `${v.id} (${v.impact ?? 'n/a'}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
  expect(summary).toEqual([]);
}

test.describe('Welcome page', () => {
  test('loads under the production security headers without errors', async ({ page }) => {
    const errors = trackPageErrors(page);
    const response = await page.goto('/');

    expect(response?.status()).toBe(200);
    expect(response?.headers()['content-security-policy']).toContain("script-src 'self'");
    await expect(page).toHaveTitle(/SignSight/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('See your board');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    // Fonts are self-hosted and must load under `font-src 'self'`.
    expect(await loadedFontFamilies(page)).toContain('Anek Latin Variable');

    expect(errors).toEqual([]);
  });

  test('has no detectable accessibility violations, by day and by night', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expectNoAccessibilityViolations(page);

    await page.getByRole('switch', { name: 'Night' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
    await expectNoAccessibilityViolations(page);
  });

  test('changes theme at once, with no fade, when the user prefers reduced motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await waitForVisualsToSettle(page);

    // Two frames after the click nothing may still be animating: a colour fade
    // would pass through low-contrast states (and ignore the user's setting).
    const stillAnimating = await page.evaluate(async () => {
      const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      document.querySelector<HTMLElement>('[role="switch"]')?.click();
      await nextFrame();
      await nextFrame();
      await nextFrame();
      return document.getAnimations().filter((a) => a.playState === 'running').length;
    });

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
    expect(stillAnimating).toBe(0);
  });

  test('remembers the night theme across reloads', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('switch', { name: 'Night' });

    await toggle.click();
    await expect(toggle).toBeChecked();

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
    await expect(page.getByRole('switch', { name: 'Night' })).toBeChecked();
  });

  test('follows the system colour scheme until the user chooses', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
  });

  test('skip link moves keyboard users to the main content', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Keyboard navigation is a desktop requirement');
    await page.goto('/');

    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeInViewport();

    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });

  test('loads the Kannada and Devanagari fonts for the script samples', async ({ page }) => {
    await page.goto('/');
    const families = await loadedFontFamilies(page);
    expect(families).toContain('Anek Kannada Variable');
    expect(families).toContain('Anek Devanagari Variable');
  });

  test('serves the app shell for unknown paths (SPA fallback)', async ({ page }) => {
    const response = await page.goto('/projects/does-not-exist');
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});

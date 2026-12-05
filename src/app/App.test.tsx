import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { usePreferencesStore } from '@/store/preferences';
import { renderApp, resetAppState, seedProject } from '@/test/app';

describe('App shell', () => {
  beforeEach(async () => {
    usePreferencesStore.setState({ theme: null });
    await resetAppState();
  });

  it('renders the landmarks and the introduction when there are no boards', async () => {
    renderApp();

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(/see your board/i);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(document.title).toMatch(/^SignSight/);
  });

  it('offers a skip link to the main content as the first focusable element', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole('heading', { level: 1 });

    await user.tab();

    const skipLink = screen.getByRole('link', { name: /skip to main content/i });
    expect(skipLink).toHaveFocus();
    expect(skipLink).toHaveAttribute('href', '#main');
  });

  it('lists the five steps of the core flow in order', async () => {
    renderApp();

    const heading = await screen.findByRole('heading', { name: /five steps/i });
    const titles = Array.from(heading.closest('section')?.querySelectorAll('h3') ?? []).map(
      (h) => h.textContent,
    );
    expect(titles).toEqual(['Photo', 'Place', 'Design', 'Preview', 'Share']);
  });

  it('marks external links as opening in a new tab, safely', async () => {
    renderApp();
    await screen.findByRole('heading', { level: 1 });

    const links = screen.getAllByRole('link', { name: /opens in a new tab/i });
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener') as string);
    }
  });

  it('switches between day and night, updates the page and remembers the choice', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole('heading', { level: 1 });

    const toggle = screen.getByRole('switch', { name: /night/i });
    expect(toggle).not.toBeChecked();
    expect(document.documentElement.dataset.theme).toBe('day');
    expect(screen.getByRole('img', { name: /by day/i })).toBeInTheDocument();

    await user.click(toggle);

    expect(toggle).toBeChecked();
    expect(document.documentElement.dataset.theme).toBe('night');
    expect(screen.getByRole('img', { name: /at night/i })).toBeInTheDocument();
    expect(usePreferencesStore.getState().theme).toBe('night');
    expect(localStorage.getItem('signsight:preferences')).toContain('"theme":"night"');
  });

  it('can be toggled with the keyboard', async () => {
    const user = userEvent.setup();
    renderApp();

    const toggle = await screen.findByRole('switch', { name: /night/i });
    toggle.focus();
    await user.keyboard(' ');

    expect(toggle).toBeChecked();
  });
});

describe('Home', () => {
  beforeEach(resetAppState);

  it('opens the "start with a photo" dialog from the introduction and returns focus on close', async () => {
    const user = userEvent.setup();
    renderApp();
    const start = await screen.findByRole('button', { name: 'Start with a photo' });

    await user.click(start);

    const dialog = await screen.findByRole('dialog', { name: 'Start with a photo' });
    expect(within(dialog).getByRole('button', { name: 'Choose a photo' })).toBeInTheDocument();
    expect(within(dialog).getByText(/never uploaded/i)).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(start).toHaveFocus();
    });
  });

  it('shows the list of boards instead of the introduction once a board exists', async () => {
    await seedProject('Sri Ganesh Stores');
    renderApp();

    expect(await screen.findByRole('heading', { level: 1, name: 'Your boards' })).toBeVisible();
    expect(screen.getByText('1 board on this device')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sri Ganesh Stores' })).toBeInTheDocument();
    expect(screen.queryByText(/see your board/i)).not.toBeInTheDocument();
    expect(document.title).toBe('Your boards · SignSight');
  });
});

describe('Routing', () => {
  beforeEach(resetAppState);

  it('shows a helpful page for an unknown address', async () => {
    const user = userEvent.setup();
    renderApp('/no/such/page');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'This page does not exist' }),
    ).toBeVisible();
    expect(document.title).toBe('Page not found · SignSight');

    await user.click(screen.getByRole('link', { name: 'Back to your boards' }));

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(/see your board/i);
  });

  it('explains when a board is not on this device', async () => {
    renderApp('/projects/made-on-another-phone');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'This board is not on this device' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to your boards' })).toHaveAttribute('href', '/');
  });

  it('moves focus to the new screen after navigating', async () => {
    const user = userEvent.setup();
    const project = await seedProject('Focus Traders');
    renderApp();

    await user.click(await screen.findByRole('link', { name: 'Focus Traders' }));

    expect(await screen.findByRole('textbox', { name: 'Board name' })).toHaveValue(project.name);
    expect(screen.getByRole('main')).toHaveFocus();
  });
});

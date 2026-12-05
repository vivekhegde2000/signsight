import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { usePreferencesStore } from '@/store/preferences';

import { App } from './App';

describe('App shell', () => {
  beforeEach(() => {
    usePreferencesStore.setState({ theme: null });
  });

  it('renders the landmarks and the main heading', () => {
    render(<App />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/see your board/i);
  });

  it('offers a skip link to the main content as the first focusable element', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.tab();

    const skipLink = screen.getByRole('link', { name: /skip to main content/i });
    expect(skipLink).toHaveFocus();
    expect(skipLink).toHaveAttribute('href', '#main');
  });

  it('lists the five steps of the core flow in order', () => {
    render(<App />);

    const steps = screen.getByRole('heading', { name: /five steps/i }).closest('section');
    const titles = Array.from(steps?.querySelectorAll('h3') ?? []).map((h) => h.textContent);
    expect(titles).toEqual(['Photo', 'Place', 'Design', 'Preview', 'Share']);
  });

  it('marks external links as opening in a new tab, safely', () => {
    render(<App />);

    for (const link of screen.getAllByRole('link', { name: /opens in a new tab/i })) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener') as string);
    }
  });

  it('switches between day and night, updates the page and remembers the choice', async () => {
    const user = userEvent.setup();
    render(<App />);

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
    render(<App />);

    const toggle = screen.getByRole('switch', { name: /night/i });
    toggle.focus();
    await user.keyboard(' ');

    expect(toggle).toBeChecked();
  });
});

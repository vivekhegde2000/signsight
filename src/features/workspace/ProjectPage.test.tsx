import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { db } from '@/db/db';
import { renderApp, resetAppState, seedProject } from '@/test/app';

describe('Board workspace', () => {
  beforeEach(resetAppState);

  it('opens a board with its name, steps and a way back', async () => {
    const project = await seedProject('Sri Ganesh Stores');
    renderApp(`/projects/${project.id}`);

    expect(await screen.findByRole('textbox', { name: 'Board name' })).toHaveValue(
      'Sri Ganesh Stores',
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sri Ganesh Stores');
    expect(screen.getByRole('link', { name: 'All boards' })).toHaveAttribute('href', '/');
    expect(screen.getByText('Saved on this device')).toBeInTheDocument();
    expect(document.title).toBe('Sri Ganesh Stores · SignSight');
  });

  it('shows the five steps: photo done, placement now, the rest coming soon', async () => {
    const project = await seedProject('Steps');
    renderApp(`/projects/${project.id}`);

    const steps = within(await screen.findByRole('list', { name: 'Steps' })).getAllByRole(
      'listitem',
    );

    expect(steps.map((step) => step.textContent)).toEqual([
      'PhotoDone',
      '2PlaceNow',
      '3DesignComing soon',
      '4PreviewComing soon',
      '5ShareComing soon',
    ]);
    expect(steps[1]).toHaveAttribute('aria-current', 'step');
    expect(steps.filter((step) => step.hasAttribute('aria-current'))).toHaveLength(1);
  });

  it('saves a new name automatically, shortly after typing stops', async () => {
    const user = userEvent.setup();
    const project = await seedProject('Draft');
    renderApp(`/projects/${project.id}`);
    const field = await screen.findByRole('textbox', { name: 'Board name' });

    await user.clear(field);
    await user.type(field, 'Lakshmi Bakery');

    expect(screen.getByText('Saving…')).toBeInTheDocument();
    await waitFor(
      async () => {
        expect((await db.projects.get(project.id))?.name).toBe('Lakshmi Bakery');
      },
      { timeout: 3000 },
    );
    expect(await screen.findByText('Saved on this device')).toBeInTheDocument();
    expect(document.title).toBe('Lakshmi Bakery · SignSight');
    expect((await db.projects.get(project.id))?.updatedAt).toBeGreaterThan(project.updatedAt);
  });

  it('never saves an empty name, and restores the last good one on leaving the field', async () => {
    const user = userEvent.setup();
    const project = await seedProject('Keep this');
    renderApp(`/projects/${project.id}`);
    const field = await screen.findByRole('textbox', { name: 'Board name' });

    await user.clear(field);
    expect(field).toHaveValue('');
    await user.tab();

    expect(field).toHaveValue('Keep this');
    expect((await db.projects.get(project.id))?.name).toBe('Keep this');
  });

  it('saves pending changes when leaving the workspace', async () => {
    const user = userEvent.setup();
    const project = await seedProject('Before');
    renderApp(`/projects/${project.id}`);
    const field = await screen.findByRole('textbox', { name: 'Board name' });

    await user.clear(field);
    await user.type(field, 'After');
    // Leave at once, before the auto-save delay has passed.
    await user.click(screen.getByRole('link', { name: 'All boards' }));

    expect(await screen.findByRole('link', { name: 'After' })).toBeInTheDocument();
    expect((await db.projects.get(project.id))?.name).toBe('After');
  });

  it('saves at once when the page is hidden', async () => {
    const user = userEvent.setup();
    const project = await seedProject('Visible');
    renderApp(`/projects/${project.id}`);
    const field = await screen.findByRole('textbox', { name: 'Board name' });

    await user.clear(field);
    await user.type(field, 'Hidden');
    window.dispatchEvent(new Event('pagehide'));

    await waitFor(async () => {
      expect((await db.projects.get(project.id))?.name).toBe('Hidden');
    });
  });

  it('explains when the board was deleted while it was open', async () => {
    const user = userEvent.setup();
    const project = await seedProject('Deleted elsewhere');
    renderApp(`/projects/${project.id}`);
    const field = await screen.findByRole('textbox', { name: 'Board name' });

    await db.projects.delete(project.id); // as another tab would
    await user.type(field, '!');

    expect(
      await screen.findByRole(
        'heading',
        { name: 'This board is not on this device' },
        { timeout: 3000 },
      ),
    ).toBeVisible();
    expect(await db.projects.count()).toBe(0);
  });
});

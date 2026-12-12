import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { db } from '@/db/db';
import { projectsRepository } from '@/db/projects';
import { renderApp, resetAppState, seedProject } from '@/test/app';

async function openMenu(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(await screen.findByRole('button', { name: `More actions for ${name}` }));
  return screen.findByRole('menu');
}

describe('Boards list', () => {
  beforeEach(resetAppState);

  it('lists boards with the most recently changed first', async () => {
    await seedProject('Older shop', { updatedAt: 1_000 });
    await seedProject('Newer shop', { updatedAt: 2_000 });
    renderApp();

    await screen.findByRole('heading', { name: 'Your boards' });
    const names = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);

    expect(names).toEqual(['Newer shop', 'Older shop']);
    expect(screen.getByText('2 boards on this device')).toBeInTheDocument();
  });

  it('links each board to its workspace', async () => {
    const project = await seedProject('Sri Ganesh Stores');
    renderApp();

    expect(await screen.findByRole('link', { name: 'Sri Ganesh Stores' })).toHaveAttribute(
      'href',
      `/projects/${project.id}`,
    );
  });

  it('says when a board was last edited', async () => {
    await seedProject('Fresh', { updatedAt: Date.now() });
    await seedProject('Stale', { updatedAt: Date.now() - 3 * 60 * 60 * 1000 });
    renderApp();

    expect(await screen.findByText('Edited now')).toBeInTheDocument();
    expect(screen.getByText('Edited 3 hours ago')).toBeInTheDocument();
  });

  it('opens the "start with a photo" dialog from the New board button', async () => {
    const user = userEvent.setup();
    await seedProject('Existing');
    renderApp();

    await user.click(await screen.findByRole('button', { name: 'New board' }));

    expect(await screen.findByRole('dialog', { name: 'Start with a photo' })).toBeVisible();
  });

  describe('rename', () => {
    it('renames a board', async () => {
      const user = userEvent.setup();
      const project = await seedProject('Old name');
      renderApp();

      const menu = await openMenu(user, 'Old name');
      await user.click(within(menu).getByRole('menuitem', { name: 'Rename' }));

      const dialog = await screen.findByRole('dialog', { name: 'Rename board' });
      const field = within(dialog).getByRole('textbox', { name: 'Board name' });
      expect(field).toHaveValue('Old name');

      await user.clear(field);
      await user.type(field, '  Sri   Ganesh Stores {Enter}');

      expect(await screen.findByRole('link', { name: 'Sri Ganesh Stores' })).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(await screen.findByText('Board renamed')).toBeInTheDocument();
      expect((await db.projects.get(project.id))?.name).toBe('Sri Ganesh Stores');
      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: 'More actions for Sri Ganesh Stores' }),
        ).toHaveFocus();
      });
    });

    it('does not accept an empty name', async () => {
      const user = userEvent.setup();
      const project = await seedProject('Keep me');
      renderApp();

      const menu = await openMenu(user, 'Keep me');
      await user.click(within(menu).getByRole('menuitem', { name: 'Rename' }));
      const dialog = await screen.findByRole('dialog', { name: 'Rename board' });
      const field = within(dialog).getByRole('textbox', { name: 'Board name' });

      await user.clear(field);
      await user.type(field, '   ');
      await user.click(within(dialog).getByRole('button', { name: 'Save' }));

      expect(within(dialog).getByRole('alert')).toHaveTextContent('Enter a name for the board.');
      expect(field).toBeInvalid();
      expect(field).toHaveAccessibleDescription('Enter a name for the board.');
      expect((await db.projects.get(project.id))?.name).toBe('Keep me');
    });

    it('changes nothing on cancel', async () => {
      const user = userEvent.setup();
      const project = await seedProject('Unchanged');
      renderApp();

      const menu = await openMenu(user, 'Unchanged');
      await user.click(within(menu).getByRole('menuitem', { name: 'Rename' }));
      const dialog = await screen.findByRole('dialog', { name: 'Rename board' });
      await user.type(within(dialog).getByRole('textbox', { name: 'Board name' }), ' edited');
      await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      expect((await db.projects.get(project.id))?.name).toBe('Unchanged');
    });
  });

  describe('delete', () => {
    it('asks first, then deletes the board and moves focus to the page heading', async () => {
      const user = userEvent.setup();
      const doomed = await seedProject('Doomed', { updatedAt: 2_000 });
      await seedProject('Kept', { updatedAt: 1_000 });
      renderApp();

      const menu = await openMenu(user, 'Doomed');
      await user.click(within(menu).getByRole('menuitem', { name: 'Delete' }));

      const dialog = await screen.findByRole('alertdialog', { name: 'Delete “Doomed”?' });
      expect(dialog).toHaveAccessibleDescription(/cannot be undone/i);

      await user.click(within(dialog).getByRole('button', { name: 'Delete board' }));

      await waitFor(() => {
        expect(screen.queryByRole('link', { name: 'Doomed' })).not.toBeInTheDocument();
      });
      expect(screen.getByRole('link', { name: 'Kept' })).toBeInTheDocument();
      expect(await screen.findByText('Board deleted')).toBeInTheDocument();
      expect(await db.projects.get(doomed.id)).toBeUndefined();
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Your boards' })).toHaveFocus();
      });
    });

    it('keeps the board on cancel', async () => {
      const user = userEvent.setup();
      const project = await seedProject('Safe');
      renderApp();

      const menu = await openMenu(user, 'Safe');
      await user.click(within(menu).getByRole('menuitem', { name: 'Delete' }));
      const dialog = await screen.findByRole('alertdialog');
      await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      });
      expect(await db.projects.get(project.id)).toBeDefined();
      expect(screen.getByRole('link', { name: 'Safe' })).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'More actions for Safe' })).toHaveFocus();
      });
    });

    it('returns to the introduction when the last board is deleted', async () => {
      const user = userEvent.setup();
      await seedProject('Only one');
      renderApp();

      const menu = await openMenu(user, 'Only one');
      await user.click(within(menu).getByRole('menuitem', { name: 'Delete' }));
      const dialog = await screen.findByRole('alertdialog');
      await user.click(within(dialog).getByRole('button', { name: 'Delete board' }));

      await waitFor(() => {
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/see your board/i);
      });
      // The list and its dialog are gone; focus must not be lost to <body>.
      await waitFor(() => {
        expect(screen.getByRole('main')).toHaveFocus();
      });
    });
  });

  describe('duplicate', () => {
    it('asks the repository for a copy named after the original', async () => {
      const user = userEvent.setup();
      const project = await seedProject('Original');
      const duplicate = vi
        .spyOn(projectsRepository, 'duplicate')
        .mockResolvedValue({ ...project, id: 'copy' });
      renderApp();

      const menu = await openMenu(user, 'Original');
      await user.click(within(menu).getByRole('menuitem', { name: 'Duplicate' }));

      expect(await screen.findByText('Board duplicated')).toBeInTheDocument();
      expect(duplicate).toHaveBeenCalledWith(project.id, 'Original (copy)');
    });

    it('tells the user when the device is out of space', async () => {
      const user = userEvent.setup();
      await seedProject('Big board');
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      vi.spyOn(projectsRepository, 'duplicate').mockRejectedValue(
        Object.assign(new Error('full'), { name: 'QuotaExceededError' }),
      );
      renderApp();

      const menu = await openMenu(user, 'Big board');
      await user.click(within(menu).getByRole('menuitem', { name: 'Duplicate' }));

      expect(await screen.findByText(/out of storage space/i)).toBeInTheDocument();
    });
  });
});

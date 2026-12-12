import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { db } from '@/db/db';
import { SETTING_KEYS } from '@/db/settings';
import { isValidQuad } from '@/lib/geometry/quad';
import { DEFAULT_CORNERS, type Project } from '@/lib/project/model';
import { renderApp, resetAppState, seedProject } from '@/test/app';

const PHOTO = { width: 4000, height: 3000 };
const PHOTO_ASPECT = PHOTO.width / PHOTO.height;

async function stored(project: Project): Promise<Project> {
  const record = await db.projects.get(project.id);
  if (!record) throw new Error('project is gone');
  return record;
}

async function storedBoard(project: Project) {
  const board = (await stored(project)).boards[0];
  if (!board) throw new Error('board is gone');
  return board;
}

async function openBoard(name = 'Lakshmi Stores') {
  const project = await seedProject(name, { photo: PHOTO });
  renderApp(`/projects/${project.id}`);
  await screen.findByRole('group', { name: 'Board corners' });
  return project;
}

const handle = (name: string) => screen.getByRole('button', { name });

describe('Placing the board', () => {
  beforeEach(resetAppState);

  it('shows the photo with four corner handles at the starting position', async () => {
    await openBoard();

    expect(
      screen.getByRole('heading', { level: 2, name: 'Mark where the board goes' }),
    ).toBeVisible();
    expect(screen.getByRole('img', { name: 'Your photo for Lakshmi Stores' })).toBeInTheDocument();
    const corners = within(screen.getByRole('group', { name: 'Board corners' })).getAllByRole(
      'button',
    );
    expect(corners.map((corner) => corner.getAttribute('aria-label'))).toEqual([
      'Top-left corner',
      'Top-right corner',
      'Bottom-right corner',
      'Bottom-left corner',
    ]);
    expect(corners.map((corner) => [corner.style.left, corner.style.top])).toEqual(
      DEFAULT_CORNERS.map(({ x, y }) => [`${String(x * 100)}%`, `${String(y * 100)}%`]),
    );
    expect(handle('Top-left corner')).toHaveAccessibleDescription(/arrow keys/);
  });

  it('moves a corner with the arrow keys, saves it, and says where it is', async () => {
    const user = userEvent.setup();
    const project = await openBoard();

    handle('Top-left corner').focus();
    await user.keyboard('{Shift>}{ArrowLeft}{ArrowLeft}{ArrowLeft}{/Shift}{ArrowUp}');

    await waitFor(async () => {
      const [topLeft] = (await storedBoard(project)).corners;
      expect(topLeft.x).toBeCloseTo(0.14, 9);
      expect(topLeft.y).toBeCloseTo(0.218, 9);
    });
    expect(
      screen.getByText('Top-left corner: 14% from the left, 22% from the top'),
    ).toHaveAttribute('role', 'status');
    // Only the moved corner changed.
    expect((await storedBoard(project)).corners.slice(1)).toEqual(DEFAULT_CORNERS.slice(1));
  });

  it('gives the design the shape of the new placement', async () => {
    const user = userEvent.setup();
    const project = await openBoard();
    // A new board on a 4:3 photo: 60 % × 20 % of the photo, so 4 : 1.
    expect((await storedBoard(project)).variants[0]?.aspect).toBeCloseTo(4, 6);

    // Make it taller: both bottom corners down by 10 % of the photo.
    const fiveBigStepsDown =
      '{Shift>}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{/Shift}';
    handle('Bottom-right corner').focus();
    await user.keyboard(fiveBigStepsDown);
    handle('Bottom-left corner').focus();
    await user.keyboard(fiveBigStepsDown);

    // Now 60 % × 30 % of a 4:3 photo: 2.67 : 1.
    await waitFor(async () => {
      expect((await storedBoard(project)).variants[0]?.aspect).toBeCloseTo(0.8 / 0.3, 6);
    });
  });

  it('never lets the keyboard fold the board over itself', async () => {
    const user = userEvent.setup();
    const project = await openBoard();

    handle('Top-left corner').focus();
    // Far more than the distance to the top-right corner.
    await user.keyboard(`{Shift>}${'{ArrowRight}'.repeat(60)}{/Shift}`);

    await waitFor(async () => {
      expect((await storedBoard(project)).corners[0].x).toBeGreaterThan(0.6);
    });
    const { corners } = await storedBoard(project);
    expect(corners[0].x).toBeLessThan(corners[1].x);
    expect(isValidQuad(corners, PHOTO_ASPECT)).toBe(true);
  });

  it('resets the corners, keeping focus on the button', async () => {
    const user = userEvent.setup();
    const project = await openBoard();
    const reset = screen.getByRole('button', { name: 'Reset corners' });
    expect(reset).toHaveAttribute('aria-disabled', 'true');

    handle('Bottom-left corner').focus();
    await user.keyboard('{Shift>}{ArrowDown}{ArrowLeft}{/Shift}');
    await waitFor(() => {
      expect(reset).not.toHaveAttribute('aria-disabled');
    });

    await user.click(reset);

    expect(reset).toHaveFocus();
    expect(reset).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('The corners are back at the starting position.')).toBeInTheDocument();
    await waitFor(async () => {
      expect((await storedBoard(project)).corners).toEqual(DEFAULT_CORNERS);
    });
  });

  it('starts from the default position when the stored corners are damaged', async () => {
    const project = await seedProject('Damaged', { photo: PHOTO });
    const [board] = project.boards;
    if (!board) throw new Error('no board');
    await db.projects.put({
      ...project,
      boards: [
        {
          ...board,
          corners: [
            { x: 0.8, y: 0.2 },
            { x: 0.2, y: 0.2 },
            { x: 0.2, y: 0.8 },
            { x: 0.8, y: 0.8 },
          ],
        },
      ],
    });
    renderApp(`/projects/${project.id}`);

    expect(await screen.findByRole('button', { name: 'Top-left corner' })).toHaveStyle({
      left: '20%',
      top: '22%',
    });
  });

  it('explains a missing photo', async () => {
    const project = await seedProject('No photo');
    renderApp(`/projects/${project.id}`);

    expect(
      await screen.findByRole('heading', { name: 'The photo for this board is missing' }),
    ).toBeVisible();
    expect(screen.queryByRole('group', { name: 'Board corners' })).not.toBeInTheDocument();
  });
});

describe('The board’s real size', () => {
  beforeEach(resetAppState);

  it('saves a size as it is typed, and gives the design that exact shape', async () => {
    const user = userEvent.setup();
    const project = await openBoard();

    await user.type(screen.getByRole('textbox', { name: 'Width' }), '8');
    await user.type(screen.getByRole('textbox', { name: 'Height' }), '2.5');

    await waitFor(async () => {
      const board = await storedBoard(project);
      expect(board.realSize).toEqual({ width: 8, height: 2.5, unit: 'ft' });
      expect(board.variants.map((design) => design.aspect)).toEqual([3.2]);
    });
    expect(screen.getByText('Shape from the size')).toBeInTheDocument();
    expect(screen.getByText(/3\.2\s:\s1 · 20 sq ft/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Board shape: 3\.2\s:\s1/ })).toBeInTheDocument();
    // The size is written on the outline over the photo, as a sign maker marks a wall.
    expect(screen.getByText('8 × 2.5 ft')).toBeInTheDocument();
  });

  it('shows the shape worked out from the corners when there is no size', async () => {
    await openBoard();

    expect(screen.getByText('Shape from the corners')).toBeInTheDocument();
    // The default corners cover 60 % × 20 % of a 4:3 photo.
    expect(screen.getByText(/about 4\s:\s1/)).toBeInTheDocument();
  });

  it('points out a missing side once the user moves on, and clears it when fixed', async () => {
    const user = userEvent.setup();
    const project = await openBoard();
    const width = screen.getByRole('textbox', { name: 'Width' });
    const height = screen.getByRole('textbox', { name: 'Height' });

    await user.type(width, '8');
    await user.tab(); // to the height field: still inside the form, so no complaint yet
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(screen.getByRole('heading', { name: 'Mark where the board goes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Enter both the width and the height, or leave both empty.',
    );
    expect(height).toHaveAttribute('aria-invalid', 'true');
    expect(height).toHaveAccessibleDescription(/Enter both the width and the height/);
    expect((await storedBoard(project)).realSize).toBeUndefined();

    await user.type(height, '2');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await waitFor(async () => {
      expect((await storedBoard(project)).realSize).toEqual({ width: 8, height: 2, unit: 'ft' });
    });
  });

  it('catches a size that cannot be right for the unit', async () => {
    const user = userEvent.setup();
    await openBoard();

    await user.type(screen.getByRole('textbox', { name: 'Width' }), '2400');
    await user.type(screen.getByRole('textbox', { name: 'Height' }), '750');
    await user.tab();
    await user.tab();
    await user.click(document.body);

    expect(await screen.findByRole('alert')).toHaveTextContent('larger than 100 m');
  });

  it('reads the numbers in the chosen unit, and remembers the unit for the next board', async () => {
    const user = userEvent.setup();
    const project = await openBoard();

    await user.click(screen.getByRole('radio', { name: 'cm (centimetres)' }));
    await user.type(screen.getByRole('textbox', { name: 'Width' }), '240');
    await user.type(screen.getByRole('textbox', { name: 'Height' }), '75');

    await waitFor(async () => {
      expect((await storedBoard(project)).realSize).toEqual({ width: 240, height: 75, unit: 'cm' });
    });
    expect(screen.getByText(/1\.8 m²/)).toBeInTheDocument();
    expect((await db.settings.get(SETTING_KEYS.lengthUnit))?.value).toBe('cm');
  });

  it('starts a new board in the unit used last', async () => {
    await db.settings.put({ key: SETTING_KEYS.lengthUnit, value: 'in', updatedAt: 1 });
    await openBoard();

    await waitFor(() => {
      expect(screen.getByRole('radio', { name: 'in (inches)' })).toBeChecked();
    });
  });

  it('clears the size, moving focus to the width field', async () => {
    const user = userEvent.setup();
    const project = await openBoard();
    await user.type(screen.getByRole('textbox', { name: 'Width' }), '6');
    await user.type(screen.getByRole('textbox', { name: 'Height' }), '2');
    await waitFor(async () => {
      expect((await storedBoard(project)).realSize).toBeDefined();
    });

    await user.click(screen.getByRole('button', { name: 'Clear size' }));

    expect(screen.getByRole('textbox', { name: 'Width' })).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Width' })).toHaveValue('');
    await waitFor(async () => {
      const board = await storedBoard(project);
      expect('realSize' in board).toBe(false);
      expect(board.variants[0]?.aspect).toBeCloseTo(4, 6);
    });
  });

  it('warns when the size and the marked corners disagree', async () => {
    const user = userEvent.setup();
    await openBoard();
    handle('Bottom-right corner').focus();
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}');

    await user.type(screen.getByRole('textbox', { name: 'Width' }), '1');
    await user.type(screen.getByRole('textbox', { name: 'Height' }), '1');

    expect(
      await screen.findByText(/The corners you marked look closer to 3\.\d\s:\s1/),
    ).toBeInTheDocument();
  });
});

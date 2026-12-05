import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { db } from '@/db/db';
import { preparePhoto } from '@/features/photo/preparePhoto';
import type { ProcessedPhoto } from '@/features/photo/processPhoto';
import { PhotoError } from '@/lib/image/photoFile';
import { renderApp, resetAppState } from '@/test/app';

// Decoding needs a real browser (covered end to end in Playwright); here the
// pipeline is replaced so the flow around it can be tested.
vi.mock('@/features/photo/preparePhoto', () => ({ preparePhoto: vi.fn() }));
const preparePhotoMock = vi.mocked(preparePhoto);

const PROCESSED: ProcessedPhoto = {
  photo: { blob: new Blob(['photo']), width: 4000, height: 3000 },
  thumbnail: { blob: new Blob(['thumbnail']), width: 640, height: 480 },
  original: { width: 4000, height: 3000 },
};

function photoFile(name = 'shop.jpg', type = 'image/jpeg'): File {
  return new File(['fake image bytes'], name, { type });
}

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  renderApp();
  await user.click(await screen.findByRole('button', { name: 'Start with a photo' }));
  return screen.findByRole('dialog', { name: 'Start with a photo' });
}

describe('Start with a photo', () => {
  beforeEach(async () => {
    await resetAppState();
    preparePhotoMock.mockReset();
  });

  it('creates a board from the chosen photo and opens it', async () => {
    const user = userEvent.setup();
    preparePhotoMock.mockResolvedValue(PROCESSED);
    const dialog = await openDialog(user);

    await user.upload(within(dialog).getByTestId('photo-input'), photoFile());

    expect(await screen.findByRole('textbox', { name: 'Board name' })).toHaveValue(
      'Untitled board',
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByText(/your board is saved on this device/i)).toBeInTheDocument();

    const [project] = await db.projects.toArray();
    expect(project).toMatchObject({ name: 'Untitled board' });
    expect(
      await db.blobs
        .where('projectId')
        .equals(project?.id ?? '')
        .count(),
    ).toBe(2);
    expect(await db.blobs.get(project?.photoId ?? '')).toMatchObject({
      kind: 'photo',
      width: 4000,
      height: 3000,
    });
  });

  it('shows progress and cannot be closed while the photo is being prepared', async () => {
    const user = userEvent.setup();
    let finish: (photo: ProcessedPhoto) => void = () => undefined;
    preparePhotoMock.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const dialog = await openDialog(user);

    await user.upload(within(dialog).getByTestId('photo-input'), photoFile());

    expect(await within(dialog).findByRole('status')).toHaveTextContent('Preparing your photo…');
    expect(within(dialog).queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    finish(PROCESSED);
    expect(await screen.findByRole('textbox', { name: 'Board name' })).toBeInTheDocument();
  });

  it.each([
    ['unsupported-type', /file type is not supported/i],
    ['decode-failed', /could not be opened/i],
    ['image-too-large', /too many pixels/i],
    ['file-too-large', /under 50 MB/i],
  ] as const)('explains a "%s" failure and lets the user try again', async (code, message) => {
    const user = userEvent.setup();
    preparePhotoMock.mockRejectedValueOnce(new PhotoError(code));
    const dialog = await openDialog(user);

    await user.upload(within(dialog).getByTestId('photo-input'), photoFile());

    const alert = await within(dialog).findByRole('alert');
    expect(alert).toHaveTextContent('That photo could not be added');
    expect(alert).toHaveTextContent(message);
    expect(await db.projects.count()).toBe(0);

    // The same file can be chosen again.
    preparePhotoMock.mockResolvedValueOnce(PROCESSED);
    await user.upload(within(dialog).getByTestId('photo-input'), photoFile());
    expect(await screen.findByRole('textbox', { name: 'Board name' })).toBeInTheDocument();
  });

  it('reports a full device as a storage problem, not a photo problem', async () => {
    const user = userEvent.setup();
    preparePhotoMock.mockRejectedValue(
      Object.assign(new Error('full'), { name: 'QuotaExceededError' }),
    );
    const dialog = await openDialog(user);

    await user.upload(within(dialog).getByTestId('photo-input'), photoFile());

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/out of storage space/i);
  });

  it('clears an error when the dialog is closed and opened again', async () => {
    const user = userEvent.setup();
    preparePhotoMock.mockRejectedValue(new PhotoError('decode-failed'));
    const dialog = await openDialog(user);
    await user.upload(within(dialog).getByTestId('photo-input'), photoFile());
    await within(dialog).findByRole('alert');

    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await user.click(await screen.findByRole('button', { name: 'Start with a photo' }));

    const reopened = await screen.findByRole('dialog', { name: 'Start with a photo' });
    expect(within(reopened).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('offers the camera only on touch devices', async () => {
    const user = userEvent.setup();
    const dialog = await openDialog(user);

    expect(within(dialog).queryByRole('button', { name: 'Take a photo' })).not.toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Choose a photo' })).toBeInTheDocument();
  });

  it('accepts a dropped photo', async () => {
    const { fireEvent } = await import('@testing-library/react');
    const user = userEvent.setup();
    preparePhotoMock.mockResolvedValue(PROCESSED);
    const dialog = await openDialog(user);
    const file = photoFile('dropped.png', 'image/png');

    const dropzone = within(dialog).getByRole('button', { name: 'Choose a photo' }).parentElement;
    if (!dropzone) throw new Error('dropzone not found');
    fireEvent.drop(dropzone, { dataTransfer: { files: [file] } });

    expect(await screen.findByRole('textbox', { name: 'Board name' })).toBeInTheDocument();
    expect(preparePhotoMock).toHaveBeenCalledWith(file);
  });
});

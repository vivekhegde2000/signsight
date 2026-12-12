import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

import { routes } from '@/app/routes';
import { db } from '@/db/db';
import { createProject, type Project } from '@/lib/project/model';
import { useProjectEditor } from '@/store/projectEditor';
import { useToasts } from '@/store/toasts';

/** Render the whole app (real routes, real stores, in-memory database) at a path. */
export function renderApp(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return { router, ...render(<RouterProvider router={router} />) };
}

/** Empty the database and stores. Call in `beforeEach` of tests that render the app. */
export async function resetAppState(): Promise<void> {
  await useProjectEditor.getState().close();
  useToasts.setState({ toasts: [] });
  await Promise.all([db.projects.clear(), db.blobs.clear(), db.settings.clear()]);
}

let seeded = 0;

interface SeedOptions {
  updatedAt?: number;
  /** Also store a photo record of this pixel size (its bytes are not a real image). */
  photo?: { width: number; height: number };
}

/**
 * Put a board straight into the database. Its images are left out unless a
 * photo is asked for: most tests are about screens that cope with a missing image.
 */
export async function seedProject(
  name: string,
  { updatedAt = Date.now(), photo }: SeedOptions = {},
): Promise<Project> {
  seeded += 1;
  const prefix = `seed-${String(seeded)}`;
  let part = 0;
  const project: Project = createProject(() => `${prefix}-${String(part++)}`, {
    name,
    variantName: 'Option 1',
    photoId: `${prefix}-photo`,
    thumbnailId: `${prefix}-thumbnail`,
    ...(photo ? { photoAspect: photo.width / photo.height } : {}),
    now: updatedAt,
  });
  await db.projects.add(project);
  if (photo) {
    await db.blobs.add({
      id: project.photoId,
      projectId: project.id,
      kind: 'photo',
      bytes: new ArrayBuffer(16),
      type: 'image/jpeg',
      width: photo.width,
      height: photo.height,
      createdAt: updatedAt,
    });
  }
  return project;
}

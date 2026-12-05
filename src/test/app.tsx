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

/**
 * Put a board straight into the database. Its images are left out: these tests
 * are about the screens, which cope with an image that is missing.
 */
export async function seedProject(name: string, updatedAt = Date.now()): Promise<Project> {
  seeded += 1;
  const prefix = `seed-${String(seeded)}`;
  let part = 0;
  const project: Project = {
    ...createProject(() => `${prefix}-${String(part++)}`, {
      name,
      variantName: 'Option 1',
      photoId: `${prefix}-photo`,
      thumbnailId: `${prefix}-thumbnail`,
      now: updatedAt,
    }),
  };
  await db.projects.add(project);
  return project;
}

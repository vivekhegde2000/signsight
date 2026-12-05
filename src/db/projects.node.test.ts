import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { ImageElement, Project } from '@/lib/project/model';

import { SignSightDatabase } from './db';
import {
  createProjectsRepository,
  ProjectNotFoundError,
  type CreateProjectInput,
  type ProjectsRepository,
} from './projects';

let database: SignSightDatabase;
let repository: ProjectsRepository;
let clock: number;
let databaseCount = 0;

function image(text: string, width = 4000, height = 3000) {
  return { blob: new Blob([text], { type: 'image/jpeg' }), width, height };
}

const text = (bytes: ArrayBuffer | undefined) => new TextDecoder().decode(bytes);

function input(name: string): CreateProjectInput {
  return {
    name,
    variantName: 'Option 1',
    photo: image(`photo of ${name}`),
    thumbnail: image(`thumbnail of ${name}`, 640, 480),
  };
}

beforeEach(() => {
  databaseCount += 1;
  database = new SignSightDatabase(`signsight-test-${String(databaseCount)}`);
  clock = 1_000;
  let nextId = 1;
  repository = createProjectsRepository({
    db: database,
    createId: () => `id-${String(nextId++)}`,
    now: () => clock,
  });
});

afterEach(async () => {
  await database.delete();
});

describe('schema', () => {
  it('opens at version 1 with the documented tables and indexes', async () => {
    await database.open();

    expect(database.verno).toBe(1);
    expect(database.tables.map((table) => table.name).sort()).toEqual([
      'blobs',
      'projects',
      'settings',
    ]);
    expect(database.projects.schema.primKey.keyPath).toBe('id');
    expect(database.projects.schema.indexes.map((index) => index.name)).toEqual(['updatedAt']);
    expect(database.blobs.schema.indexes.map((index) => index.name)).toEqual(['projectId']);
    expect(database.settings.schema.primKey.keyPath).toBe('key');
  });
});

describe('createFromPhoto', () => {
  it('stores the project with its photo and thumbnail', async () => {
    const project = await repository.createFromPhoto(input('Sri Ganesh Stores'));

    expect(await repository.get(project.id)).toEqual(project);
    expect(project).toMatchObject({ name: 'Sri Ganesh Stores', createdAt: 1_000 });

    const photo = await repository.getBlob(project.photoId);
    const thumbnail = await repository.getBlob(project.thumbnailId);
    expect(photo).toMatchObject({
      projectId: project.id,
      kind: 'photo',
      width: 4000,
      height: 3000,
    });
    expect(thumbnail).toMatchObject({ projectId: project.id, kind: 'thumbnail', width: 640 });
    expect(text(photo?.bytes)).toBe('photo of Sri Ganesh Stores');
    expect(photo?.type).toBe('image/jpeg');
    // Raw bytes, not a Blob: WebKit cannot store Blobs in private browsing.
    expect(photo?.bytes).toBeInstanceOf(ArrayBuffer);
    expect(photo).not.toHaveProperty('blob');
  });

  it('stores nothing at all if any part fails', async () => {
    const first = await repository.createFromPhoto(input('First'));
    // Force a key collision on the second project's photo.
    const colliding = createProjectsRepository({
      db: database,
      createId: () => first.photoId,
      now: () => clock,
    });

    await expect(colliding.createFromPhoto(input('Second'))).rejects.toThrow();

    expect(await repository.count()).toBe(1);
    expect(await database.blobs.count()).toBe(2);
  });
});

describe('list', () => {
  it('returns the most recently changed project first', async () => {
    const older = await repository.createFromPhoto(input('Older'));
    clock = 2_000;
    const newer = await repository.createFromPhoto(input('Newer'));

    expect((await repository.list()).map((project) => project.name)).toEqual(['Newer', 'Older']);

    clock = 3_000;
    await repository.rename(older.id, 'Older, renamed');

    expect((await repository.list()).map((project) => project.id)).toEqual([older.id, newer.id]);
  });

  it('is empty on a new device', async () => {
    expect(await repository.list()).toEqual([]);
    expect(await repository.count()).toBe(0);
  });
});

describe('save', () => {
  it('writes the changes and stamps the time', async () => {
    const project = await repository.createFromPhoto(input('Draft'));
    clock = 4_000;

    const saved = await repository.save({ ...project, name: 'Final' });

    expect(saved).toMatchObject({ name: 'Final', createdAt: 1_000, updatedAt: 4_000 });
    expect(await repository.get(project.id)).toEqual(saved);
  });

  it('refuses to bring back a project that was deleted', async () => {
    const project = await repository.createFromPhoto(input('Gone'));
    await repository.remove(project.id);

    await expect(repository.save(project)).rejects.toBeInstanceOf(ProjectNotFoundError);
    expect(await repository.count()).toBe(0);
  });
});

describe('rename', () => {
  it('changes the name and the time, and nothing else', async () => {
    const project = await repository.createFromPhoto(input('Old name'));
    clock = 5_000;

    const renamed = await repository.rename(project.id, 'New name');

    expect(renamed).toEqual({ ...project, name: 'New name', updatedAt: 5_000 });
  });

  it('fails for a project that does not exist', async () => {
    await expect(repository.rename('missing', 'Name')).rejects.toMatchObject({
      name: 'ProjectNotFoundError',
      projectId: 'missing',
    });
  });
});

describe('duplicate', () => {
  it('copies the project and its images under new ids', async () => {
    const source = await repository.createFromPhoto(input('Original'));
    clock = 6_000;

    const copy = await repository.duplicate(source.id, 'Original (copy)');

    expect(copy.id).not.toBe(source.id);
    expect(copy).toMatchObject({ name: 'Original (copy)', createdAt: 6_000, updatedAt: 6_000 });
    expect(copy.photoId).not.toBe(source.photoId);
    expect(copy.thumbnailId).not.toBe(source.thumbnailId);

    const photo = await repository.getBlob(copy.photoId);
    expect(photo).toMatchObject({ projectId: copy.id, kind: 'photo', width: 4000, height: 3000 });
    expect(text(photo?.bytes)).toBe('photo of Original');
    expect(photo?.type).toBe('image/jpeg');
    expect(await repository.count()).toBe(2);
    expect(await database.blobs.count()).toBe(4);
  });

  it('copies images placed on the design too', async () => {
    const source = await repository.createFromPhoto(input('With logo'));
    await database.blobs.add({
      id: 'logo',
      projectId: source.id,
      kind: 'asset',
      bytes: new TextEncoder().encode('logo').buffer,
      type: 'image/png',
      width: 200,
      height: 200,
      createdAt: clock,
    });
    const logo: ImageElement = {
      id: 'element-1',
      type: 'image',
      blobId: 'logo',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
    };
    const [board] = source.boards;
    const [design] = board?.variants ?? [];
    if (!board || !design) throw new Error('unexpected project shape');
    const withLogo: Project = {
      ...source,
      boards: [{ ...board, variants: [{ ...design, elements: [logo] }] }],
    };
    await repository.save(withLogo);

    const copy = await repository.duplicate(source.id, 'Copy');

    const copiedElement = copy.boards[0]?.variants[0]?.elements[0];
    if (copiedElement?.type !== 'image') throw new Error('expected an image element');
    expect(copiedElement.blobId).not.toBe('logo');
    expect(await repository.getBlob(copiedElement.blobId)).toMatchObject({
      projectId: copy.id,
      kind: 'asset',
    });
  });

  it('leaves the original untouched when the copy is deleted', async () => {
    const source = await repository.createFromPhoto(input('Original'));
    const copy = await repository.duplicate(source.id, 'Copy');

    await repository.remove(copy.id);

    expect(await repository.get(source.id)).toEqual(source);
    expect(await repository.getBlob(source.photoId)).toBeDefined();
    expect(await repository.getBlob(source.thumbnailId)).toBeDefined();
  });

  it('copies nothing when an image is missing', async () => {
    const source = await repository.createFromPhoto(input('Damaged'));
    await database.blobs.delete(source.thumbnailId);

    await expect(repository.duplicate(source.id, 'Copy')).rejects.toThrow(/no copy for blob/);

    expect(await repository.count()).toBe(1);
    expect(await database.blobs.count()).toBe(1);
  });

  it('fails for a project that does not exist', async () => {
    await expect(repository.duplicate('missing', 'Copy')).rejects.toBeInstanceOf(
      ProjectNotFoundError,
    );
  });
});

describe('remove', () => {
  it('deletes the project and all of its images, and only those', async () => {
    const doomed = await repository.createFromPhoto(input('Doomed'));
    const kept = await repository.createFromPhoto(input('Kept'));

    await repository.remove(doomed.id);

    expect(await repository.get(doomed.id)).toBeUndefined();
    expect(await database.blobs.where('projectId').equals(doomed.id).count()).toBe(0);
    expect(await repository.get(kept.id)).toEqual(kept);
    expect(await database.blobs.where('projectId').equals(kept.id).count()).toBe(2);
  });

  it('is not an error for a project that is already gone', async () => {
    await expect(repository.remove('missing')).resolves.toBeUndefined();
  });
});

describe('persistence', () => {
  it('finds everything again after the database is closed and reopened', async () => {
    const project = await repository.createFromPhoto(input('Survivor'));
    const name = database.name;
    database.close();

    const reopened = new SignSightDatabase(name);
    const again = createProjectsRepository({ db: reopened });
    try {
      expect(await again.list()).toEqual([project]);
      expect(text((await again.getBlob(project.photoId))?.bytes)).toBe('photo of Survivor');
    } finally {
      reopened.close();
    }
  });

  it('keeps each database separate', async () => {
    await repository.createFromPhoto(input('Mine'));
    const other = new SignSightDatabase(`${database.name}-other`);
    try {
      expect(await other.projects.count()).toBe(0);
    } finally {
      await other.delete();
    }
    expect(await Dexie.exists(database.name)).toBe(true);
  });
});

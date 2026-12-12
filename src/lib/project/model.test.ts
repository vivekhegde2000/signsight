import { describe, expect, it } from 'vitest';

import {
  cloneProject,
  collectBlobIds,
  createProject,
  DEFAULT_CORNERS,
  DEFAULT_DESIGN_ASPECT,
  normalizeProjectName,
  PROJECT_NAME_MAX_LENGTH,
  PROJECT_SCHEMA_VERSION,
  type ImageElement,
  type Project,
  type TextElement,
} from './model';

function sequentialIds(prefix = 'id'): () => string {
  let next = 1;
  return () => `${prefix}-${String(next++)}`;
}

function sampleProject(): Project {
  return createProject(sequentialIds(), {
    name: 'Sri Ganesh Stores',
    variantName: 'Option 1',
    photoId: 'photo-1',
    thumbnailId: 'thumb-1',
    now: 1_000,
  });
}

const logo: ImageElement = {
  id: 'element-logo',
  type: 'image',
  blobId: 'logo-1',
  x: 10,
  y: 10,
  width: 100,
  height: 100,
  rotation: 0,
  opacity: 1,
};

const title: TextElement = {
  id: 'element-title',
  type: 'text',
  text: 'ಶ್ರೀ ಗಣೇಶ ಸ್ಟೋರ್ಸ್',
  fontFamily: 'Anek Kannada',
  fontWeight: 700,
  fontSize: 120,
  fill: { type: 'solid', color: '#ffffff' },
  align: 'center',
  letterSpacing: 0,
  lineHeight: 1.1,
  x: 0,
  y: 0,
  width: 1000,
  height: 200,
  rotation: 0,
  opacity: 1,
  glows: true,
};

function withElements(project: Project): Project {
  const [board] = project.boards;
  const [design] = board?.variants ?? [];
  if (!board || !design) throw new Error('sample project has no design');
  return {
    ...project,
    boards: [{ ...board, variants: [{ ...design, elements: [logo, title] }] }],
  };
}

describe('createProject', () => {
  it('creates one board with one design, stamped with the schema version and time', () => {
    const project = sampleProject();

    expect(project).toMatchObject({
      schemaVersion: PROJECT_SCHEMA_VERSION,
      name: 'Sri Ganesh Stores',
      photoId: 'photo-1',
      thumbnailId: 'thumb-1',
      createdAt: 1_000,
      updatedAt: 1_000,
    });
    expect(project.boards).toHaveLength(1);
    expect(project.boards[0]?.variants).toHaveLength(1);
    expect(project.boards[0]?.variants[0]?.name).toBe('Option 1');
    expect(project.boards[0]?.activeVariant).toBe(0);
  });

  it('gives the project, board and design different ids', () => {
    const project = sampleProject();
    const ids = [project.id, project.boards[0]?.id, project.boards[0]?.variants[0]?.id];
    expect(new Set(ids).size).toBe(3);
  });

  it('starts the board at the default corners without sharing the constant', () => {
    const project = sampleProject();
    const corners = project.boards[0]?.corners;

    expect(corners).toEqual(DEFAULT_CORNERS);
    expect(corners).not.toBe(DEFAULT_CORNERS);
    expect(corners?.[0]).not.toBe(DEFAULT_CORNERS[0]);
  });

  it('gives the first design the shape of the default corners on the photo', () => {
    const landscape = createProject(sequentialIds(), {
      name: 'Wide photo',
      variantName: 'Option 1',
      photoId: 'p',
      thumbnailId: 't',
      photoAspect: 4 / 3,
      now: 1,
    });
    const portrait = createProject(sequentialIds(), {
      name: 'Tall photo',
      variantName: 'Option 1',
      photoId: 'p',
      thumbnailId: 't',
      photoAspect: 3 / 4,
      now: 1,
    });

    // The default corners span 60 % of the width and 20 % of the height.
    expect(landscape.boards[0]?.variants[0]?.aspect).toBeCloseTo((0.6 * 4) / 3 / 0.2, 9);
    expect(portrait.boards[0]?.variants[0]?.aspect).toBeCloseTo((0.6 * 3) / 4 / 0.2, 9);
  });

  it('falls back to a common shop board shape when the photo’s shape is unknown', () => {
    expect(sampleProject().boards[0]?.variants[0]?.aspect).toBe(DEFAULT_DESIGN_ASPECT);
  });

  it('is plain data that survives a structured clone unchanged', () => {
    const project = withElements(sampleProject());
    expect(structuredClone(project)).toEqual(project);
  });
});

describe('normalizeProjectName', () => {
  it('trims and collapses whitespace', () => {
    expect(normalizeProjectName('  Sri   Ganesh\n Stores \t', 'x')).toBe('Sri Ganesh Stores');
  });

  it('returns the fallback when nothing usable is left', () => {
    expect(normalizeProjectName('', 'Untitled board')).toBe('Untitled board');
    expect(normalizeProjectName(' \n\t ', 'Untitled board')).toBe('Untitled board');
  });

  it('limits the length', () => {
    const name = normalizeProjectName('a'.repeat(PROJECT_NAME_MAX_LENGTH + 20), 'x');
    expect(name).toHaveLength(PROJECT_NAME_MAX_LENGTH);
  });

  it('cuts by code point, never through the middle of an emoji', () => {
    const name = normalizeProjectName('🪔'.repeat(PROJECT_NAME_MAX_LENGTH + 5), 'x');
    expect(Array.from(name)).toHaveLength(PROJECT_NAME_MAX_LENGTH);
    expect(Array.from(name).every((character) => character === '🪔')).toBe(true);
  });

  it('does not leave a trailing space after cutting', () => {
    const raw = `${'a'.repeat(PROJECT_NAME_MAX_LENGTH - 1)} b`;
    expect(normalizeProjectName(raw, 'x')).toBe('a'.repeat(PROJECT_NAME_MAX_LENGTH - 1));
  });

  it('keeps Indic text intact', () => {
    expect(normalizeProjectName(' ಶ್ರೀ ಗಣೇಶ ಸ್ಟೋರ್ಸ್ ', 'x')).toBe('ಶ್ರೀ ಗಣೇಶ ಸ್ಟೋರ್ಸ್');
  });
});

describe('collectBlobIds', () => {
  it('lists the photo and thumbnail of a new project', () => {
    expect(collectBlobIds(sampleProject())).toEqual(['photo-1', 'thumb-1']);
  });

  it('includes images placed on any design, once each', () => {
    const project = withElements(sampleProject());
    const [board] = project.boards;
    const [design] = board?.variants ?? [];
    if (!board || !design) throw new Error('unreachable');
    const twoVariants: Project = {
      ...project,
      boards: [{ ...board, variants: [design, { ...design, id: 'design-2' }] }],
    };

    expect(collectBlobIds(twoVariants)).toEqual(['photo-1', 'thumb-1', 'logo-1']);
  });
});

describe('cloneProject', () => {
  const blobIdMap = new Map([
    ['photo-1', 'photo-copy'],
    ['thumb-1', 'thumb-copy'],
    ['logo-1', 'logo-copy'],
  ]);

  it('copies the content under new ids and points at the copied images', () => {
    const source = withElements(sampleProject());
    const copy = cloneProject(sequentialIds('copy'), source, {
      name: 'Sri Ganesh Stores (copy)',
      now: 5_000,
      blobIdMap,
    });

    expect(copy.id).not.toBe(source.id);
    expect(copy.name).toBe('Sri Ganesh Stores (copy)');
    expect(copy.createdAt).toBe(5_000);
    expect(copy.updatedAt).toBe(5_000);
    expect(copy.photoId).toBe('photo-copy');
    expect(copy.thumbnailId).toBe('thumb-copy');

    const sourceDesign = source.boards[0]?.variants[0];
    const copyDesign = copy.boards[0]?.variants[0];
    expect(copy.boards[0]?.id).not.toBe(source.boards[0]?.id);
    expect(copyDesign?.id).not.toBe(sourceDesign?.id);
    expect(copyDesign?.elements.map((element) => element.id)).not.toEqual(
      sourceDesign?.elements.map((element) => element.id),
    );
    expect(copyDesign?.elements[0]).toMatchObject({ type: 'image', blobId: 'logo-copy' });
    expect(copyDesign?.elements[1]).toMatchObject({ type: 'text', text: title.text, glows: true });
  });

  it('shares nothing with the original', () => {
    const source = withElements(sampleProject());
    const snapshot = structuredClone(source);
    const copy = cloneProject(sequentialIds('copy'), source, { name: 'Copy', now: 1, blobIdMap });

    const corner = copy.boards[0]?.corners[0];
    const element = copy.boards[0]?.variants[0]?.elements[1];
    if (!corner || element?.type !== 'text') throw new Error('unexpected copy shape');
    corner.x = 0.99;
    element.text = 'changed';
    element.fill = { type: 'solid', color: '#000000' };

    expect(source).toEqual(snapshot);
  });

  it('refuses to copy when an image has no copy, so images are never shared', () => {
    const source = withElements(sampleProject());
    const incomplete = new Map([
      ['photo-1', 'photo-copy'],
      ['thumb-1', 'thumb-copy'],
    ]);

    expect(() =>
      cloneProject(sequentialIds('copy'), source, { name: 'Copy', now: 1, blobIdMap: incomplete }),
    ).toThrow(/logo-1/);
  });
});

/**
 * The SignSight project data model (see docs/ARCHITECTURE.md#data-model).
 *
 * Pure types and factories: no React, no DOM, no database. Everything here is
 * plain JSON-compatible data, so it can be stored, exported and migrated.
 */
import { estimateAspect } from '@/lib/geometry/aspect';
import { copyQuad, type Quad } from '@/lib/geometry/point';
import type { LengthUnit } from '@/lib/units/length';

export type { Point, Quad } from '@/lib/geometry/point';
export { LENGTH_UNITS, type LengthUnit } from '@/lib/units/length';

/** Bump when the stored shape of a project changes, and add a migration in src/db. */
export const PROJECT_SCHEMA_VERSION = 1;

export const PROJECT_NAME_MAX_LENGTH = 80;

/** Phase 1 allows up to three design variants per board (P1-10). */
export const MAX_VARIANTS_PER_BOARD = 3;

// ── Geometry ────────────────────────────────────────────────────────────────

/**
 * The widest and tallest board shapes (width ÷ height). A 25 : 1 strip covers
 * a long fascia above a row of shutters; anything beyond is almost certainly a
 * typing mistake, and would leave the design too thin to work on.
 */
export const MIN_BOARD_ASPECT = 1 / 25;
export const MAX_BOARD_ASPECT = 25;

export function clampAspect(aspect: number): number {
  return Math.min(MAX_BOARD_ASPECT, Math.max(MIN_BOARD_ASPECT, aspect));
}

/** A board's real size, as the user entered it. */
export interface RealSize {
  width: number;
  height: number;
  unit: LengthUnit;
}

// ── Design ──────────────────────────────────────────────────────────────────

export const MATERIAL_IDS = ['flex', 'acp-3d', 'glow-box', 'neon', 'acrylic'] as const;
export type MaterialId = (typeof MATERIAL_IDS)[number];

export type Fill =
  | { type: 'solid'; color: string }
  | { type: 'linear'; angle: number; stops: { offset: number; color: string }[] };

interface BaseElement {
  id: string;
  /** Design space: the board is 1000 units wide and `1000 / aspect` high. */
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  /** Part of the night glow mask. */
  glows?: boolean;
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  fontFamily: string;
  fontWeight: number;
  fontSize: number;
  fill: Fill;
  stroke?: { color: string; width: number };
  shadow?: { color: string; blur: number; dx: number; dy: number };
  align: 'left' | 'center' | 'right';
  letterSpacing: number;
  lineHeight: number;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  /** Key of the image in the `blobs` table. */
  blobId: string;
}

export interface ShapeElement extends BaseElement {
  type: 'rect' | 'ellipse' | 'line';
  fill: Fill;
  cornerRadius?: number;
}

export type DesignElement = TextElement | ImageElement | ShapeElement;

export interface Design {
  id: string;
  name: string;
  /** Width divided by height. */
  aspect: number;
  material: MaterialId;
  background: Fill;
  elements: DesignElement[];
}

// ── Board and project ───────────────────────────────────────────────────────

export interface Board {
  id: string;
  corners: Quad;
  realSize?: RealSize;
  /** 1 to {@link MAX_VARIANTS_PER_BOARD} designs. */
  variants: Design[];
  activeVariant: number;
}

export interface Project {
  id: string;
  schemaVersion: number;
  name: string;
  /** Key of the working photo in the `blobs` table. */
  photoId: string;
  /** Key of the small preview image shown in the project list. */
  thumbnailId: string;
  /** Phase 1: exactly one board. */
  boards: Board[];
  createdAt: number;
  updatedAt: number;
}

// ── Factories ───────────────────────────────────────────────────────────────

export type IdFactory = () => string;

/**
 * Where a new board first appears: a wide rectangle in the upper middle of the
 * photo, which is where a shop board usually sits. The user adjusts it in the
 * placement step.
 */
export const DEFAULT_CORNERS: Quad = [
  { x: 0.2, y: 0.22 },
  { x: 0.8, y: 0.22 },
  { x: 0.8, y: 0.42 },
  { x: 0.2, y: 0.42 },
];

/**
 * A common shop board proportion (for example 8 ft × 2.5 ft). Used only when
 * the photo's shape is unknown; otherwise a new board takes the shape of its
 * default corners on the photo.
 */
export const DEFAULT_DESIGN_ASPECT = 3.2;

const DEFAULT_BACKGROUND: Fill = { type: 'solid', color: '#c93d1c' };

export function createDesign(
  createId: IdFactory,
  name: string,
  aspect: number = DEFAULT_DESIGN_ASPECT,
): Design {
  return {
    id: createId(),
    name,
    aspect,
    material: 'flex',
    background: { ...DEFAULT_BACKGROUND },
    elements: [],
  };
}

/**
 * A new board at the default position. With the photo's shape (width ÷
 * height), its design starts with the shape the default corners show on that
 * photo, so placement and design agree from the start.
 */
export function createBoard(createId: IdFactory, variantName: string, photoAspect?: number): Board {
  const estimated = photoAspect === undefined ? null : estimateAspect(DEFAULT_CORNERS, photoAspect);
  return {
    id: createId(),
    corners: copyQuad(DEFAULT_CORNERS),
    variants: [
      createDesign(createId, variantName, clampAspect(estimated ?? DEFAULT_DESIGN_ASPECT)),
    ],
    activeVariant: 0,
  };
}

export interface NewProjectInput {
  name: string;
  /** Name of the first design variant, from the current language. */
  variantName: string;
  photoId: string;
  thumbnailId: string;
  /** The photo's width ÷ height, when known. */
  photoAspect?: number;
  now: number;
}

export function createProject(createId: IdFactory, input: NewProjectInput): Project {
  return {
    id: createId(),
    schemaVersion: PROJECT_SCHEMA_VERSION,
    name: input.name,
    photoId: input.photoId,
    thumbnailId: input.thumbnailId,
    boards: [createBoard(createId, input.variantName, input.photoAspect)],
    createdAt: input.now,
    updatedAt: input.now,
  };
}

// ── Rules ───────────────────────────────────────────────────────────────────

/**
 * Clean up a name typed by the user: collapse whitespace, trim, limit length.
 * Returns `fallback` when nothing usable is left.
 */
export function normalizeProjectName(raw: string, fallback: string): string {
  const cleaned = raw.replace(/\s+/gu, ' ').trim();
  if (cleaned === '') return fallback;
  // Cut by code point so an emoji or a combined Indic syllable is not split in half.
  return Array.from(cleaned).slice(0, PROJECT_NAME_MAX_LENGTH).join('').trim();
}

/** Every blob id a project refers to: its photo, thumbnail and any placed images. */
export function collectBlobIds(project: Project): string[] {
  const ids = new Set<string>([project.photoId, project.thumbnailId]);
  for (const board of project.boards) {
    for (const design of board.variants) {
      for (const element of design.elements) {
        if (element.type === 'image') ids.add(element.blobId);
      }
    }
  }
  return [...ids];
}

/**
 * A deep copy of a project with fresh ids throughout, for "Duplicate".
 * `blobIdMap` maps each old blob id to its copy; unknown ids are an error, so a
 * duplicate can never silently share images with the original.
 */
export function cloneProject(
  createId: IdFactory,
  source: Project,
  options: { name: string; now: number; blobIdMap: ReadonlyMap<string, string> },
): Project {
  const mapBlob = (id: string): string => {
    const mapped = options.blobIdMap.get(id);
    if (mapped === undefined) throw new Error(`cloneProject: no copy for blob "${id}"`);
    return mapped;
  };

  return {
    ...source,
    id: createId(),
    name: options.name,
    photoId: mapBlob(source.photoId),
    thumbnailId: mapBlob(source.thumbnailId),
    createdAt: options.now,
    updatedAt: options.now,
    boards: source.boards.map((board) => ({
      ...board,
      id: createId(),
      corners: copyQuad(board.corners),
      ...(board.realSize ? { realSize: { ...board.realSize } } : {}),
      variants: board.variants.map((design) => ({
        ...structuredClone(design),
        id: createId(),
        elements: design.elements.map((element) => {
          const copy = structuredClone(element);
          copy.id = createId();
          if (copy.type === 'image') copy.blobId = mapBlob(copy.blobId);
          return copy;
        }),
      })),
    })),
  };
}

import Dexie, { type EntityTable } from 'dexie';

import type { Project } from '@/lib/project/model';

/**
 * On-device storage (see docs/ARCHITECTURE.md#storage-dexie--indexeddb).
 *
 * Schema changes: add a new `this.version(n)` block below, never edit an
 * existing one, and add a unit test for the upgrade in `migrations.node.test.ts`.
 */

export const DATABASE_NAME = 'signsight';

export const BLOB_KINDS = ['photo', 'thumbnail', 'asset'] as const;
export type BlobKind = (typeof BLOB_KINDS)[number];

/**
 * A stored image. Each one belongs to exactly one project and is deleted with it.
 *
 * The file is kept as raw bytes plus its MIME type, not as a `Blob`: WebKit
 * refuses to store Blobs in IndexedDB in private browsing, and has a history
 * of losing them elsewhere. Bytes are stored reliably by every browser.
 */
export interface BlobRecord {
  id: string;
  projectId: string;
  kind: BlobKind;
  /** The encoded image file (JPEG, PNG…). */
  bytes: ArrayBuffer;
  /** MIME type of `bytes`, for example `image/jpeg`. */
  type: string;
  /** Pixel size, so layouts can reserve space without decoding the image. */
  width: number;
  height: number;
  createdAt: number;
}

export interface SettingRecord {
  key: string;
  value: unknown;
  updatedAt: number;
}

export class SignSightDatabase extends Dexie {
  projects!: EntityTable<Project, 'id'>;
  blobs!: EntityTable<BlobRecord, 'id'>;
  settings!: EntityTable<SettingRecord, 'key'>;

  constructor(name: string = DATABASE_NAME) {
    super(name);

    // v1 (M1): projects listed by last change; blobs found by owning project.
    this.version(1).stores({
      projects: 'id, updatedAt',
      blobs: 'id, projectId',
      settings: 'key',
    });
  }
}

/** The app's single database connection. Tests create their own instances. */
export const db = new SignSightDatabase();

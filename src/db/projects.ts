import { createId as defaultCreateId } from '@/lib/id';
import {
  cloneProject,
  collectBlobIds,
  createProject,
  type IdFactory,
  type Project,
} from '@/lib/project/model';

import { db as defaultDb, type BlobKind, type BlobRecord, type SignSightDatabase } from './db';

/** An image ready to store: the encoded file and its pixel size. */
export interface StoredImageInput {
  blob: Blob;
  width: number;
  height: number;
}

export interface CreateProjectInput {
  name: string;
  /** Name of the first design variant, in the user's language. */
  variantName: string;
  photo: StoredImageInput;
  thumbnail: StoredImageInput;
}

export class ProjectNotFoundError extends Error {
  readonly projectId: string;

  constructor(projectId: string) {
    super(`Project "${projectId}" does not exist on this device`);
    this.name = 'ProjectNotFoundError';
    this.projectId = projectId;
  }
}

interface RepositoryOptions {
  db?: SignSightDatabase;
  createId?: IdFactory;
  now?: () => number;
}

/**
 * All reads and writes of projects and their images. Every write that touches
 * more than one record runs in a transaction, so a project and its images are
 * always created, copied and deleted together.
 */
export function createProjectsRepository({
  db = defaultDb,
  createId = defaultCreateId,
  now = Date.now,
}: RepositoryOptions = {}) {
  function blobRecord(
    id: string,
    projectId: string,
    kind: BlobKind,
    image: StoredImageInput,
    bytes: ArrayBuffer,
    createdAt: number,
  ): BlobRecord {
    return {
      id,
      projectId,
      kind,
      bytes,
      type: image.blob.type,
      width: image.width,
      height: image.height,
      createdAt,
    };
  }

  async function requireProject(id: string): Promise<Project> {
    const project = await db.projects.get(id);
    if (!project) throw new ProjectNotFoundError(id);
    return project;
  }

  return {
    /** All projects, most recently changed first. */
    list(): Promise<Project[]> {
      return db.projects.orderBy('updatedAt').reverse().toArray();
    },

    get(id: string): Promise<Project | undefined> {
      return db.projects.get(id);
    },

    count(): Promise<number> {
      return db.projects.count();
    },

    getBlob(id: string): Promise<BlobRecord | undefined> {
      return db.blobs.get(id);
    },

    /** Create a project from a prepared photo and its thumbnail. */
    async createFromPhoto(input: CreateProjectInput): Promise<Project> {
      // Read the files before the transaction starts: an IndexedDB transaction
      // closes as soon as it has to wait for anything other than the database.
      const [photoBytes, thumbnailBytes] = await Promise.all([
        input.photo.blob.arrayBuffer(),
        input.thumbnail.blob.arrayBuffer(),
      ]);

      return db.transaction('rw', db.projects, db.blobs, async () => {
        const createdAt = now();
        // The project id is needed for the blobs, and the blob ids for the project.
        const photoId = createId();
        const thumbnailId = createId();
        const project = createProject(createId, {
          name: input.name,
          variantName: input.variantName,
          photoId,
          thumbnailId,
          photoAspect: input.photo.width / input.photo.height,
          now: createdAt,
        });

        await db.blobs.bulkAdd([
          blobRecord(photoId, project.id, 'photo', input.photo, photoBytes, createdAt),
          blobRecord(
            thumbnailId,
            project.id,
            'thumbnail',
            input.thumbnail,
            thumbnailBytes,
            createdAt,
          ),
        ]);
        await db.projects.add(project);
        return project;
      });
    },

    /**
     * Save changes to a project and stamp `updatedAt`. Fails if the project was
     * deleted meanwhile (for example in another tab), so it is never resurrected.
     */
    save(project: Project): Promise<Project> {
      return db.transaction('rw', db.projects, async () => {
        await requireProject(project.id);
        const saved: Project = { ...project, updatedAt: now() };
        await db.projects.put(saved);
        return saved;
      });
    },

    rename(id: string, name: string): Promise<Project> {
      return db.transaction('rw', db.projects, async () => {
        const project = await requireProject(id);
        const renamed: Project = { ...project, name, updatedAt: now() };
        await db.projects.put(renamed);
        return renamed;
      });
    },

    /** Copy a project and every image it uses. The copy shares nothing with the original. */
    duplicate(id: string, name: string): Promise<Project> {
      return db.transaction('rw', db.projects, db.blobs, async () => {
        const source = await requireProject(id);
        const createdAt = now();

        const sourceBlobs = await db.blobs.bulkGet(collectBlobIds(source));
        const blobIdMap = new Map<string, string>();
        const blobCopies: BlobRecord[] = [];
        for (const record of sourceBlobs) {
          if (!record) continue; // cloneProject reports the missing id below
          const copyId = createId();
          blobIdMap.set(record.id, copyId);
          blobCopies.push({ ...record, id: copyId, createdAt });
        }

        const copy = cloneProject(createId, source, { name, now: createdAt, blobIdMap });
        await db.blobs.bulkAdd(blobCopies.map((record) => ({ ...record, projectId: copy.id })));
        await db.projects.add(copy);
        return copy;
      });
    },

    /** Delete a project and all of its images. Deleting a missing project is not an error. */
    remove(id: string): Promise<void> {
      return db.transaction('rw', db.projects, db.blobs, async () => {
        await db.blobs.where('projectId').equals(id).delete();
        await db.projects.delete(id);
      });
    },
  };
}

export type ProjectsRepository = ReturnType<typeof createProjectsRepository>;

/** Repository bound to the app database. */
export const projectsRepository = createProjectsRepository();

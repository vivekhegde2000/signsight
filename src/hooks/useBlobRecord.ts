import { useLiveQuery } from 'dexie-react-hooks';

import type { BlobRecord } from '@/db/db';
import { projectsRepository } from '@/db/projects';

/** A stored image record, kept up to date. `undefined` while loading or when missing. */
export function useBlobRecord(blobId: string | undefined): BlobRecord | undefined {
  return useLiveQuery(() => (blobId ? projectsRepository.getBlob(blobId) : undefined), [blobId]);
}

import { useLiveQuery } from 'dexie-react-hooks';

import type { BlobRecord } from '@/db/db';
import { projectsRepository } from '@/db/projects';

/**
 * A stored image record, kept up to date: `undefined` while loading, `null`
 * when there is no such image (or no id).
 */
export function useBlobRecord(blobId: string | undefined): BlobRecord | null | undefined {
  return useLiveQuery(
    async () => (blobId ? ((await projectsRepository.getBlob(blobId)) ?? null) : null),
    [blobId],
  );
}

import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { projectsRepository } from '@/db/projects';
import { isQuotaExceededError, requestPersistentStorage } from '@/db/storage';
import { preparePhoto } from '@/features/photo/preparePhoto';
import { PhotoError, type PhotoErrorCode } from '@/lib/image/photoFile';
import type { Project } from '@/lib/project/model';

export type CreateBoardState =
  { status: 'idle' } | { status: 'preparing' } | { status: 'error'; code: PhotoErrorCode };

/**
 * Create a board from a photo: prepare the image, store it with a new project,
 * then ask the browser to keep our data. Reports failures as codes the
 * interface can explain.
 */
export function useCreateBoard(onCreated: (project: Project) => void) {
  const { t } = useTranslation();
  const [state, setState] = useState<CreateBoardState>({ status: 'idle' });
  const busy = useRef(false);

  const createFromFile = useCallback(
    async (file: File) => {
      if (busy.current) return; // ignore a second file while one is being prepared
      busy.current = true;
      setState({ status: 'preparing' });

      try {
        const { photo, thumbnail } = await preparePhoto(file);
        const project = await projectsRepository.createFromPhoto({
          name: t('projects.defaultName'),
          variantName: t('projects.defaultVariantName'),
          photo,
          thumbnail,
        });
        // Best-effort and never blocks: the board is already saved.
        void requestPersistentStorage();
        setState({ status: 'idle' });
        onCreated(project);
      } catch (error) {
        let code: PhotoErrorCode = 'unknown';
        if (error instanceof PhotoError) code = error.code;
        else if (isQuotaExceededError(error)) code = 'storage-full';
        if (code === 'unknown') console.error('SignSight: creating a board failed', error);
        setState({ status: 'error', code });
      } finally {
        busy.current = false;
      }
    },
    [onCreated, t],
  );

  const reset = useCallback(() => {
    if (!busy.current) setState({ status: 'idle' });
  }, []);

  return { state, createFromFile, reset };
}

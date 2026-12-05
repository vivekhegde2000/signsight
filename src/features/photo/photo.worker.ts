import { isPhotoErrorCode, PhotoError, type PhotoErrorCode } from '@/lib/image/photoFile';

import { canProcessPhotos, processPhoto, type ProcessedPhoto } from './processPhoto';

/**
 * Photo decoding and scaling off the main thread, so the interface stays
 * responsive while a 12 MP photo is prepared. Protocol: one request, one reply,
 * matched by `id`.
 */

export interface PhotoWorkerRequest {
  id: number;
  file: Blob;
}

export type PhotoWorkerResponse =
  | { id: number; ok: true; result: ProcessedPhoto }
  /** `unsupported` asks the caller to process on the main thread instead. */
  | { id: number; ok: false; code: PhotoErrorCode | 'unsupported' };

/** The part of the worker global scope used here (the app is typed against the DOM lib). */
interface WorkerScope {
  onmessage: ((event: MessageEvent<PhotoWorkerRequest>) => void) | null;
  postMessage: (message: PhotoWorkerResponse) => void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = (event) => {
  const { id, file } = event.data;

  const reply = (response: PhotoWorkerResponse) => {
    scope.postMessage(response);
  };

  if (!canProcessPhotos()) {
    reply({ id, ok: false, code: 'unsupported' });
    return;
  }

  processPhoto(file).then(
    (result) => {
      reply({ id, ok: true, result });
    },
    (error: unknown) => {
      const code =
        error instanceof PhotoError && isPhotoErrorCode(error.code) ? error.code : 'unknown';
      reply({ id, ok: false, code });
    },
  );
};

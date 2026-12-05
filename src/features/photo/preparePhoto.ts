import { PhotoError, validatePhotoFile } from '@/lib/image/photoFile';

import type { PhotoWorkerRequest, PhotoWorkerResponse } from './photo.worker';
import { canProcessPhotos, processPhoto, type ProcessedPhoto } from './processPhoto';

/**
 * Entry point for adding a photo: validate, then decode and scale in a Web
 * Worker. Falls back to the main thread where workers or OffscreenCanvas are
 * missing, so the feature works on every browser that can decode the image.
 */

let worker: Worker | null | undefined; // undefined: not tried yet; null: unavailable
let nextRequestId = 1;
const pending = new Map<
  number,
  { resolve: (response: PhotoWorkerResponse) => void; reject: (error: unknown) => void }
>();

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  if (typeof Worker !== 'function') return (worker = null);

  try {
    const created = new Worker(new URL('./photo.worker.ts', import.meta.url), {
      type: 'module',
      name: 'signsight-photo',
    });
    created.onmessage = (event: MessageEvent<PhotoWorkerResponse>) => {
      const request = pending.get(event.data.id);
      pending.delete(event.data.id);
      request?.resolve(event.data);
    };
    // A worker that fails to load or crashes: fail what is waiting and stop using it.
    created.onerror = (event) => {
      event.preventDefault();
      disableWorker(new Error(event.message || 'Photo worker failed'));
    };
    worker = created;
  } catch {
    worker = null;
  }
  return worker;
}

function disableWorker(reason: unknown): void {
  worker?.terminate();
  worker = null;
  for (const request of pending.values()) request.reject(reason);
  pending.clear();
}

function processInWorker(target: Worker, file: Blob): Promise<PhotoWorkerResponse> {
  return new Promise((resolve, reject) => {
    const id = nextRequestId++;
    pending.set(id, { resolve, reject });
    const request: PhotoWorkerRequest = { id, file };
    target.postMessage(request);
  });
}

async function processOnMainThread(file: Blob): Promise<ProcessedPhoto> {
  if (!canProcessPhotos()) throw new PhotoError('decode-failed');
  return processPhoto(file);
}

/**
 * Prepare a user's photo for storage.
 * @throws {PhotoError} with a code the interface can explain to the user.
 */
export async function preparePhoto(file: File): Promise<ProcessedPhoto> {
  const invalid = validatePhotoFile(file);
  if (invalid) throw new PhotoError(invalid);

  const target = getWorker();
  if (!target) return processOnMainThread(file);

  let response: PhotoWorkerResponse;
  try {
    response = await processInWorker(target, file);
  } catch {
    // The worker itself broke (blocked, crashed, out of memory): try once on the main thread.
    return processOnMainThread(file);
  }

  if (response.ok) return response.result;
  if (response.code === 'unsupported') {
    disableWorker(new Error('Photo worker unsupported'));
    return processOnMainThread(file);
  }
  throw new PhotoError(response.code);
}

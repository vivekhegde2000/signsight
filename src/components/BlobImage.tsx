import { useEffect, useRef, type ComponentProps } from 'react';

import type { BlobRecord } from '@/db/db';
import { cn } from '@/lib/cn';

interface BlobImageProps extends Omit<ComponentProps<'img'>, 'src' | 'width' | 'height'> {
  /** The stored image; `undefined` while loading, `null` when it is missing. */
  record: BlobRecord | null | undefined;
  alt: string;
}

/**
 * Shows an image stored in IndexedDB.
 *
 * The object URL is created and revoked inside one effect and set straight on
 * the element, so it cannot leak or be used after it is revoked (which the
 * usual "URL in state" pattern risks under React StrictMode).
 */
export function BlobImage({ record, alt, className, ...props }: BlobImageProps) {
  const ref = useRef<HTMLImageElement>(null);
  const bytes = record?.bytes;
  const type = record?.type;

  useEffect(() => {
    const image = ref.current;
    if (!image || !bytes) return;
    const url = URL.createObjectURL(new Blob([bytes], type ? { type } : {}));
    image.src = url;
    return () => {
      image.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
  }, [bytes, type]);

  return (
    <img
      ref={ref}
      alt={alt}
      // Intrinsic size reserves the right space before the pixels arrive.
      width={record?.width}
      height={record?.height}
      decoding="async"
      draggable={false}
      className={cn(!bytes && 'invisible', className)}
      {...props}
    />
  );
}

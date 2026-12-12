import { useCallback, useState } from 'react';

export interface ElementSize<T extends Element> {
  /** Attach to the element to measure. */
  ref: (node: T | null) => (() => void) | undefined;
  /** The element, once mounted. */
  element: T | null;
  /** Content-box size in CSS pixels; 0 × 0 until measured. */
  width: number;
  height: number;
}

/** The rendered size of an element, kept up to date with a ResizeObserver. */
export function useElementSize<T extends Element>(): ElementSize<T> {
  const [element, setElement] = useState<T | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const ref = useCallback((node: T | null) => {
    setElement(node);
    if (!node) return undefined;

    const update = (width: number, height: number) => {
      setSize((previous) =>
        previous.width === width && previous.height === height ? previous : { width, height },
      );
    };
    const initial = node.getBoundingClientRect();
    update(initial.width, initial.height);

    const observer = new ResizeObserver(([entry]) => {
      if (entry) update(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(node);
    // React 19 calls this instead of `ref(null)` when the element goes away.
    return () => {
      observer.disconnect();
      setElement(null);
    };
  }, []);

  return { ref, element, ...size };
}

import { useState } from 'react';

/**
 * The value, or the last non-null value once it becomes `null`.
 *
 * A dialog driven by "the item being edited, or null" would lose its content
 * the moment it starts closing; this keeps the content in place while the
 * closing animation plays.
 */
export function useLastPresent<T>(value: T | null): T | null {
  const [last, setLast] = useState(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}

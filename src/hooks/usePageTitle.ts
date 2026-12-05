import { useEffect } from 'react';

/** Set the browser tab title for the current page (also announced by screen readers on navigation). */
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = title;
  }, [title]);
}

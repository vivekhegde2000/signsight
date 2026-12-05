import { useSyncExternalStore } from 'react';

/**
 * The current time, refreshed every 30 seconds, for "edited 5 minutes ago"
 * labels. Reading the clock during render would be impure; this keeps one
 * shared timer for every component that needs the time, and stops it when
 * none is mounted.
 */

const TICK_MS = 30_000;

let now = Date.now();
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function refresh(): void {
  now = Date.now();
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (timer === undefined) {
    now = Date.now();
    timer = setInterval(refresh, TICK_MS);
    // A tab that was in the background may have a stale time: refresh when it returns.
    document.addEventListener('visibilitychange', refresh);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
      document.removeEventListener('visibilitychange', refresh);
    }
  };
}

export function useNow(): number {
  return useSyncExternalStore(
    subscribe,
    () => now,
    () => now,
  );
}

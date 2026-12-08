import { useSyncExternalStore } from 'react';

/**
 * Whether the path is being rebuilt right now, so the home list can tell "your path is
 * empty" from "your path is not ready yet".
 *
 * The rebuild is a backend call (`POST /mlp/recompute`) made from the (app) layout, and
 * the list lives several components away, so the state sits here rather than in either.
 * It matters on first sign-in: the path is empty until the first rebuild lands, and the
 * backend can take half a minute to wake. Without this the list said "Nothing on your
 * path right now" for that whole time.
 *
 *  - running: a rebuild is in flight
 *  - failed:  the last rebuild did not finish (timeout, no connection, server error)
 *  - idle:    anything else, including "the snapshot was fresh, nothing to do"
 */
export type MlpRecomputeStatus = 'idle' | 'running' | 'failed';

let status: MlpRecomputeStatus = 'idle';
let retry: (() => void) | null = null;
const listeners = new Set<() => void>();

export function setMlpRecomputeStatus(next: MlpRecomputeStatus): void {
  if (next === status) return;
  status = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useMlpRecomputeStatus(): MlpRecomputeStatus {
  return useSyncExternalStore(subscribe, () => status);
}

/** The hook that owns the rebuild registers how to run it again; null when it unmounts. */
export function registerMlpRecomputeRetry(fn: (() => void) | null): void {
  retry = fn;
}

/** Run the rebuild again, ignoring freshness. Does nothing if no one is registered. */
export function retryMlpRecompute(): void {
  retry?.();
}

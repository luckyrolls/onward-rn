import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useUserId } from './useUserId';
import { triggerMlpRecompute, WAKE_TIMEOUT_MS } from '@/lib/orchestration';
import { getLastRecomputeAt, STALE_THRESHOLD_MS } from '@/lib/mlpFreshness';
import { registerMlpRecomputeRetry, setMlpRecomputeStatus } from '@/lib/mlpRecomputeStatus';

/**
 * On cold start and every return to the foreground, recompute the MLP if its
 * snapshot may be stale (last successful recompute older than STALE_THRESHOLD_MS,
 * or never recorded). This is what makes time-based due-ness actually fire — e.g.
 * a recurring questionnaire that comes due N days out surfaces on the next app
 * open instead of waiting for onboarding/completion to rebuild the snapshot.
 *
 * triggerMlpRecompute records the freshness timestamp on success, so onboarding
 * and completion recomputes seed it and this check won't double-fire after them.
 *
 * Best-effort throughout: any failure leaves the existing snapshot in place (the
 * timestamp only advances on success) and retries on the next foreground. No
 * scheduler, no push, no background tasks, no retry loop.
 *
 * It also publishes whether a rebuild is running or has failed
 * (src/lib/mlpRecomputeStatus.ts). Right after sign-in the path is empty until this
 * call lands, and the backend may take half a minute to wake, so the home list needs
 * to know the difference between "empty" and "not ready yet". For the same reason this
 * call waits WAKE_TIMEOUT_MS rather than the shared 30 seconds.
 */
export function useMlpForegroundRecompute() {
  const { data: userId } = useUserId();
  const queryClient = useQueryClient();
  const inFlight = useRef(false);

  const maybeRecompute = useCallback(async (force = false) => {
    if (!userId || inFlight.current) return;

    if (!force) {
      const last = await getLastRecomputeAt(userId);
      if (last !== null && Date.now() - last < STALE_THRESHOLD_MS) return; // still fresh
      // Another call may have started while the freshness read was in flight.
      if (inFlight.current) return;
    }

    inFlight.current = true;
    setMlpRecomputeStatus('running');
    try {
      await triggerMlpRecompute(userId, { timeoutMs: WAKE_TIMEOUT_MS }); // marks freshness on success
      // Awaited, so the list has the rebuilt path before "running" is cleared.
      await queryClient.invalidateQueries({ queryKey: ['mlp', 'upcoming', userId] });
      setMlpRecomputeStatus('idle');
    } catch {
      // Best-effort: keep the existing snapshot; retry on the next foreground, or at once
      // if the list is empty and the person taps "Try again".
      setMlpRecomputeStatus('failed');
    } finally {
      inFlight.current = false;
    }
  }, [userId, queryClient]);

  useEffect(() => {
    void maybeRecompute(); // cold start (and once userId first resolves)
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void maybeRecompute();
    });
    registerMlpRecomputeRetry(() => { void maybeRecompute(true); });
    return () => {
      sub.remove();
      registerMlpRecomputeRetry(null);
      setMlpRecomputeStatus('idle');
    };
  }, [maybeRecompute]);
}

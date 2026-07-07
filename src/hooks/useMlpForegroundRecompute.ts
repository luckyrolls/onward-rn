import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useUserId } from './useUserId';
import { triggerMlpRecompute } from '@/lib/orchestration';
import { getLastRecomputeAt, STALE_THRESHOLD_MS } from '@/lib/mlpFreshness';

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
 */
export function useMlpForegroundRecompute() {
  const { data: userId } = useUserId();
  const queryClient = useQueryClient();
  const inFlight = useRef(false);

  const maybeRecompute = useCallback(async () => {
    if (!userId || inFlight.current) return;

    const last = await getLastRecomputeAt(userId);
    if (last !== null && Date.now() - last < STALE_THRESHOLD_MS) return; // still fresh

    inFlight.current = true;
    try {
      await triggerMlpRecompute(userId); // marks the freshness timestamp on success
      await queryClient.invalidateQueries({ queryKey: ['mlp', 'upcoming', userId] });
    } catch {
      // Best-effort: keep the existing snapshot; retry on the next foreground.
    } finally {
      inFlight.current = false;
    }
  }, [userId, queryClient]);

  useEffect(() => {
    maybeRecompute(); // cold start (and once userId first resolves)
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') maybeRecompute();
    });
    return () => sub.remove();
  }, [maybeRecompute]);
}

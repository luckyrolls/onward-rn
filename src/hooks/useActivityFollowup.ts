import { useQuery } from '@tanstack/react-query';
import { backendGet, BackendNoSessionError } from '@/lib/backend';
import { useUserId } from './useUserId';
import type { RecentFollowup, RecentFollowupsResponse } from '@/types/domain';

/**
 * The signed-in user's follow-up row for one activity, if the backend still reports it.
 *
 * Reads `GET /activity-followups/recent` (api-contract §10), which returns every
 * `committed` row plus everything resolved in the last 14 days. We filter by lesson id
 * rather than asking for one row, because that is the only route that exposes a resolved
 * follow-up — `/due` never returns one.
 *
 * `null` means "no row the backend will tell us about", which is the end card's cue to
 * offer the three choices. That is also the whole of F49: a row resolved more than 14 days
 * ago drops out of `/recent`, so the choices reappear. Every tap in that state is a
 * server-side no-op returning the existing row with `awarded: 0`, so nothing is
 * double-paid — cosmetic, and deliberately not special-cased.
 */
export function useActivityFollowup(lessonId: string) {
  const { data: userId } = useUserId();

  return useQuery({
    queryKey: ['activityFollowup', userId, lessonId],
    enabled: !!userId && !!lessonId,
    // The end card is the only consumer and it must not show a stale state after a
    // finish, so this is always refetched rather than served from cache.
    staleTime: 0,
    retry: 0,
    queryFn: async (): Promise<RecentFollowup | null> => {
      try {
        const { followups } = await backendGet<RecentFollowupsResponse>(
          '/activity-followups/recent'
        );
        return followups.find(f => f.lesson_id === lessonId) ?? null;
      } catch (err) {
        // A signed-out user has no follow-ups to show rather than an error to report.
        if (err instanceof BackendNoSessionError) return null;
        throw err;
      }
    },
  });
}

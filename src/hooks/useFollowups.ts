import { useQuery } from '@tanstack/react-query';
import { backendGet, BackendNoSessionError } from '@/lib/backend';
import { useUserId } from './useUserId';
import type {
  DueFollowupsResponse,
  FollowupDisplay,
  RecentFollowup,
  RecentFollowupsResponse,
} from '@/types/domain';

export interface FollowupCardRow {
  row: RecentFollowup;
  show: FollowupDisplay;
}

/**
 * Decides how one row shows. Pure, so the card stays dumb.
 *
 * `done` covers both a self-reported "did it" and a data verification: the contract
 * distinguishes them (`resolved_by`, and the reader shows a separate
 * "Your account shows progress on this" with an Illustrative tag) but this card
 * deliberately shows both as "Done".
 */
export function followupDisplay(row: RecentFollowup, isDue: boolean): FollowupDisplay {
  if (row.status === 'skipped') return { kind: 'skipped' };
  if (row.status === 'done') return { kind: 'done' };
  // Committed. Due now if /due lists it. If its due date has passed and /due does NOT list
  // it, the asks are exhausted or grace has run out, so it has lapsed — /due applies both
  // limits server-side, which is why nothing here reads app_settings.
  if (isDue) return { kind: 'committed', due: true };
  const past = row.due_at !== null && new Date(row.due_at).getTime() <= Date.now();
  return past ? { kind: 'lapsed' } : { kind: 'committed', due: false };
}

/**
 * The signed-in user's follow-ups for the home card (api-contract §10).
 *
 * Two reads, because neither route alone is enough. `/recent` carries every committed row
 * plus anything resolved in the last 14 days, which is the only way to show a resolved
 * follow-up at all — but it has no "is due" flag (F48). `/due` supplies exactly that, and
 * applies the asks and grace limits server-side.
 *
 * Returns EVERY row with its display state and lets each consumer filter, because they want
 * different slices: the home card wants only what is due, the To do tab wants committed
 * rows due or not, and the Completed list needs the skipped ones to exclude them.
 */
export function useFollowups() {
  const { data: userId } = useUserId();

  return useQuery({
    queryKey: ['followups', userId],
    enabled: !!userId,
    // Due-ness is time-based and answers change it, so this is never served stale.
    staleTime: 0,
    retry: 0,
    queryFn: async (): Promise<FollowupCardRow[]> => {
      try {
        const [recent, due] = await Promise.all([
          backendGet<RecentFollowupsResponse>('/activity-followups/recent'),
          backendGet<DueFollowupsResponse>('/activity-followups/due'),
        ]);

        const dueIds = new Set(due.followups.map(f => f.id));

        return recent.followups.map(row => ({
          row,
          show: followupDisplay(row, dueIds.has(row.id)),
        }));
      } catch (err) {
        // Signed out means nothing to show, not an error to surface.
        if (err instanceof BackendNoSessionError) return [];
        throw err;
      }
    },
  });
}

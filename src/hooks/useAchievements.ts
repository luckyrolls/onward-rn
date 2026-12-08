import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import {
  completionLineText,
  computeAchievements,
  newlyEarned,
  type AchievementInput,
  type AchievementSummary,
} from '@/lib/achievements';
import { useUserId } from './useUserId';
import { useUserProfile } from './useUserProfile';

/** Everything `computeAchievements` needs except the points total, which the profile holds. */
type AchievementHistory = Omit<AchievementInput, 'points'>;

const PAGE_SIZE = 1000;

interface Page<T> {
  data: T[] | null;
  error: unknown;
  count: number | null;
}

/**
 * Every row of a query, however many there are. One request when they fit in a page; the
 * exact count says when to stop, so a server-side row cap smaller than PAGE_SIZE cannot
 * end the read early and quietly undercount someone's history.
 */
async function readAll<T>(page: (from: number, to: number) => PromiseLike<Page<T>>): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error, count } = await page(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) throw error;
    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length === 0 || (count !== null && rows.length >= count)) return rows;
  }
}

/**
 * The signed-in person's own history, read under the existing row policies.
 *
 * `useCompletedItems` cannot serve this: it stops at 50 rows and has no dates. This reads
 * three narrow columns sets, with no cap:
 *
 *  - `completed_items`: one row per completion, with when and what kind;
 *  - `user_activity_followups`: one row per activity the person has answered. `done` rows
 *    are the small steps, and the full set says which `completed_items` lessons are
 *    activities rather than guides (an activity writes a completion row the moment any
 *    choice is made, including "Not for me", so its row must not count as a guide);
 *  - `moosie_awards`: only to put a date on a point level.
 *
 * A refused or failed read of the first two is an error the screen shows, never an empty
 * history: zero achievements would be a wrong answer, not a missing one. The ledger is
 * different because nothing is decided by it. If it cannot be read the point levels are
 * still earned (the total says so) and are shown without a date.
 *
 * The key sits under ['completed', userId], so every completion that already invalidates
 * that key refreshes this too.
 */
function useAchievementHistory() {
  const { data: userId } = useUserId();

  return useQuery({
    queryKey: ['completed', userId, 'history'],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<AchievementHistory> => {
      if (!userId) throw new Error('Not authenticated');

      const [completions, followups, pointEvents] = await Promise.all([
        readAll(
          (from, to) =>
            supabase
              .from('completed_items')
              .select('id, created_at, item_type, item_id, lesson_id', { count: 'exact' })
              .eq('user_id', userId)
              .order('id', { ascending: true })
              .range(from, to)
        ),
        readAll(
          (from, to) =>
            supabase
              .from('user_activity_followups')
              .select('id, lesson_id, status, resolved_at', { count: 'exact' })
              .eq('user_id', userId)
              .order('id', { ascending: true })
              .range(from, to)
        ),
        readAll(
          (from, to) =>
            supabase
              .from('moosie_awards')
              .select('id, amount, created_at', { count: 'exact' })
              .eq('user_id', userId)
              .order('created_at', { ascending: true })
              .order('id', { ascending: true })
              .range(from, to)
        ).catch((error: unknown) => {
          logger.warn('[achievements] points ledger not readable; levels shown without dates', error);
          return null;
        }),
      ]);

      const activityLessons = new Set(followups.map(f => f.lesson_id));
      const smallSteps = followups.flatMap(f =>
        f.status === 'done' && f.resolved_at !== null ? [f.resolved_at] : []
      );

      return {
        pointEvents: pointEvents?.map(p => ({ at: p.created_at, amount: p.amount })) ?? null,
        guideCompletions: completions
          .filter(c => c.item_type === 'lesson' && !activityLessons.has(c.lesson_id ?? c.item_id ?? ''))
          .map(c => c.created_at),
        smallSteps,
        checkIns: completions.filter(c => c.item_type === 'questionnaire').map(c => c.created_at),
        // Showing up: any completion, and the day a small step was marked done.
        activity: [...completions.map(c => c.created_at), ...smallSteps],
      };
    },
  });
}

/**
 * What is earned and what is next. Worked out afresh from the history and the points total
 * every time either changes; nothing about achievements is stored, here or on the server.
 */
export function useAchievements() {
  const history = useAchievementHistory();
  const profile = useUserProfile();

  const historyData = history.data;
  const points = profile.data?.moosies;

  const data = useMemo<AchievementSummary | undefined>(
    () =>
      historyData !== undefined && points !== undefined
        ? computeAchievements({ ...historyData, points })
        : undefined,
    [historyData, points]
  );

  const error = history.error ?? profile.error ?? null;
  const refetchHistory = history.refetch;
  const refetchProfile = profile.refetch;
  const refetch = useCallback(() => {
    void refetchHistory();
    void refetchProfile();
  }, [refetchHistory, refetchProfile]);

  return { data, error, isPending: data === undefined && error === null, refetch };
}

/**
 * For a completion screen: says what the completion that just happened earned.
 *
 * Call `mark()` in the same handler that fires the completion, before it is sent. That
 * records what was earned up to then; once the history and the points total have been
 * read again, anything earned that was not in that record is new. It is a comparison of
 * before and after held in this component's memory and nothing else, so leaving the
 * screen forgets it, and a retake (which changes nothing) says nothing.
 */
export function useAchievementMoment() {
  const { data } = useAchievements();
  const [before, setBefore] = useState<ReadonlySet<string> | null>(null);

  const mark = useCallback(() => {
    // Not loaded yet: there is no "before" to compare with, so say nothing rather than
    // announce everything the person had already earned.
    if (!data) return;
    setBefore(new Set(data.earned.map(a => a.id)));
  }, [data]);

  const line =
    before !== null && data ? completionLineText(newlyEarned(before, data.earned).map(a => a.name)) : null;

  return { mark, line };
}

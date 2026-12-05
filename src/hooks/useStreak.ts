import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';

export interface StreakData {
  count: number;
  dates: Date[];
}

/** A fresh object each time: never hand callers a shared mutable array. */
const noStreak = (): StreakData => ({ count: 0, dates: [] });

/**
 * completed_items_streak returns a row only for users whose latest streak ended today or
 * yesterday (backend audit, 2026-11-25) — for most users, most of the time, there is no row.
 *
 * That is a streak of zero, not an error and not a missing value, so this hook always
 * resolves to a StreakData and never to null. Callers then have one state fewer to get
 * wrong, which is what made the old shape risky: a view whose absence is normal should not
 * look like a failure.
 *
 * Both columns are guarded because both are nullable in the generated types. The previous
 * version dereferenced streak_dates directly, which throws on a row that has one.
 */
export function useStreak() {
  const { data: userId } = useUserId();

  return useQuery({
    queryKey: ['streak', userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<StreakData> => {
      if (!userId) return noStreak();

      const { data, error } = await supabase
        .from('completed_items_streak')
        .select('max_unique_weekday_streak, streak_dates')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw error;
      if (!data) return noStreak();

      return {
        count: data.max_unique_weekday_streak ?? 0,
        dates: (data.streak_dates ?? []).map(d => new Date(d)),
      };
    },
  });
}

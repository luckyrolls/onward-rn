import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';

interface StreakViewRow {
  user_id: string;
  max_unique_weekday_streak: number;
  weekday_names: string[];
  streak_dates: string[];
}

export interface StreakData {
  count: number;
  dates: Date[];
}

export function useStreak() {
  const { data: userId } = useUserId();

  return useQuery({
    queryKey: ['streak', userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<StreakData | null> => {
      if (!userId) return null;

      const { data, error } = await supabase
        .from('completed_items_streak')
        .select('max_unique_weekday_streak, streak_dates')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw error;
      if (!data) return null;

      // View rows type as { [key: string]: unknown } — cast at the boundary.
      const row = data as unknown as StreakViewRow;
      return {
        count: row.max_unique_weekday_streak,
        dates: row.streak_dates.map(d => new Date(d)),
      };
    },
  });
}

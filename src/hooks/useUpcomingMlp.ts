import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import type { MlpItem } from '@/types/domain';

export function useUpcomingMlp() {
  const { data: userId } = useUserId();

  return useQuery({
    queryKey: ['mlp', 'upcoming', userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<MlpItem[]> => {
      if (!userId) return [];

      // user_mlp_not_completed is a server-side view that anti-joins user_mlp against
      // completed_items (on user_id + item_id + item_type), applies the per-user mlp_limit
      // from user_configurations, and orders by position. Simpler and correct vs. two queries.
      const { data, error } = await supabase
        .from('user_mlp_not_completed')
        .select(
          'item_id, item_type, item_name, item_description, task_image, abbreviated_title, track_name, with_quiz'
        )
        .eq('user_id', userId);

      if (error) throw error;

      return (data ?? []).map(row => ({
        id: row.item_id,
        itemId: row.item_id,
        itemType: (row.item_type ?? 'lesson') as 'lesson' | 'questionnaire',
        itemName: row.item_name ?? '',
        itemDescription: row.item_description ?? null,
        taskImage: row.task_image ?? null,
        abbreviatedTitle: row.abbreviated_title ?? null,
        trackName: row.track_name ?? null,
        withQuiz: row.with_quiz ?? false,
      }));
    },
  });
}

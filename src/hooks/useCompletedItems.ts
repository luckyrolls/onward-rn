import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import type { MlpItem } from '@/types/domain';

export function useCompletedItems() {
  const { data: userId } = useUserId();

  return useQuery({
    queryKey: ['completed', userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<MlpItem[]> => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from('completed_items')
        .select('id, item_id, item_type, item_name, with_quiz, task_image, abbreviated_title, item_description')
        .eq('user_id', userId)
        .order('id', { ascending: false })
        .limit(50);

      if (error) throw error;

      return (data ?? []).map(row => ({
        id: String(row.id),
        itemId: row.item_id ?? '',
        itemType: (row.item_type ?? 'lesson') as 'lesson' | 'questionnaire',
        itemName: row.item_name || row.abbreviated_title || 'Lesson',
        itemDescription: row.item_description ?? null,
        taskImage: row.task_image ?? null,
        abbreviatedTitle: row.abbreviated_title ?? null,
        trackName: null,
        withQuiz: row.with_quiz ?? false,
      }));
    },
  });
}

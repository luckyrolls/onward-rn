import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import type { MlpItem } from '@/types/domain';

export function useFavorites() {
  const { data: userId } = useUserId();

  return useQuery({
    queryKey: ['favorites', userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<MlpItem[]> => {
      // TypeScript guard — enabled ensures userId is defined when queryFn runs
      if (!userId) return [];

      const { data, error } = await supabase
        .from('starred_items')
        .select(`
          id,
          item_id,
          lesson_id,
          lesson:lessons!lesson_id(lesson_name, description, image_url, with_quiz)
        `)
        // Column name has a literal space — this is a schema quirk in starred_items
        .eq('user id', userId);

      if (error) throw error;

      return (data ?? []).map(row => {
        // PostgREST returns to-one embeds as a single object; handle array defensively
        const lesson = Array.isArray(row.lesson)
          ? (row.lesson[0] ?? null)
          : row.lesson;
        return {
          id: String(row.id),
          itemId: row.item_id ?? row.lesson_id ?? '',
          itemType: 'lesson' as const,
          // See useCompletedItems: no kind read on this list in this slice.
          kind: null,
          itemName: lesson?.lesson_name ?? 'Lesson',
          itemDescription: lesson?.description ?? null,
          taskImage: lesson?.image_url ?? null,
          abbreviatedTitle: null,
          trackName: null,
          withQuiz: lesson?.with_quiz ?? false,
          topicLabel: null,
          topicColor: null,
        };
      });
    },
  });
}

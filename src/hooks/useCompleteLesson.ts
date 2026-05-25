import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';

export function useCompleteLesson() {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();

  return useMutation({
    mutationFn: async (lessonId: string) => {
      if (!userId) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('user_lesson_progress')
        .upsert(
          { user_id: userId, lesson_id: lessonId, is_completed: true },
          { onConflict: 'user_id,lesson_id' }
        );

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mlp', 'upcoming', userId] });
    },
  });
}

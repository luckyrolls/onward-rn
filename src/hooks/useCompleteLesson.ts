import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import { useAwardMoosies } from './useAwardMoosies';
import { logger } from '@/lib/logger';

interface CompleteLessonInput {
  lessonId: string;
  lessonName: string;
  description: string | null;
  withQuiz: boolean;
  points: number;
}

export function useCompleteLesson() {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();
  const { mutate: awardMoosies } = useAwardMoosies();

  return useMutation({
    mutationFn: async ({ lessonId, lessonName, description, withQuiz }: CompleteLessonInput) => {
      if (!userId) throw new Error('Not authenticated');

      // Check first-time completion before upserting so we don't double-award Moosies on retakes
      const { data: existing } = await supabase
        .from('user_lesson_progress')
        .select('is_completed')
        .eq('user_id', userId)
        .eq('lesson_id', lessonId)
        .maybeSingle();
      const wasAlreadyCompleted = existing?.is_completed === true;

      const { error: progressError } = await supabase
        .from('user_lesson_progress')
        .upsert(
          { user_id: userId, lesson_id: lessonId, is_completed: true },
          { onConflict: 'user_id,lesson_id' }
        );
      if (progressError) throw progressError;

      if (!wasAlreadyCompleted) {
        const { error: completedError } = await supabase
          .from('completed_items')
          .insert({
            user_id: userId,
            item_id: lessonId,
            item_type: 'lesson',
            lesson_id: lessonId,
            questionnaire_id: null,
            item_name: lessonName,
            item_description: description ?? '',
            with_quiz: withQuiz,
            score: 0,
          });
        if (completedError) throw completedError;
      }

      return { wasAlreadyCompleted };
    },
    onSuccess: ({ wasAlreadyCompleted }, variables) => {
      queryClient.invalidateQueries({ queryKey: ['mlp', 'upcoming', userId] });
      queryClient.invalidateQueries({ queryKey: ['completed', userId] });
      // Award Moosies on first completion only — covers both quiz and non-quiz lessons
      if (!wasAlreadyCompleted && variables.points > 0) {
        awardMoosies(variables.points);
      }
    },
    onError: (error, variables) => {
      logger.captureException(error, { lessonId: variables.lessonId });
    },
  });
}

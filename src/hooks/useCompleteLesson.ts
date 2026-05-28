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

      const { error: progressError } = await supabase
        .from('user_lesson_progress')
        .upsert(
          { user_id: userId, lesson_id: lessonId, is_completed: true },
          { onConflict: 'user_id,lesson_id' }
        );
      if (progressError) throw progressError;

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

    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['mlp', 'upcoming', userId] });
      queryClient.invalidateQueries({ queryKey: ['completed', userId] });
      // Only award Moosies here for no-quiz lessons; quiz lessons award after quiz completes
      if (!variables.withQuiz && variables.points > 0) {
        awardMoosies(variables.points);
      }
    },
    onError: (error, variables) => {
      logger.captureException(error, { lessonId: variables.lessonId });
    },
  });
}

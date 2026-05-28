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

      // Gate on completed_items existence — same source of truth as the MLP view.
      // Checking user_lesson_progress.is_completed was unreliable: if that flag was set
      // but completed_items was missing (e.g. deleted in testing), the item would stay
      // on the MLP forever because the INSERT was skipped.
      const { data: existingCompletion } = await supabase
        .from('completed_items')
        .select('id')
        .eq('user_id', userId)
        .eq('item_id', lessonId)
        .eq('item_type', 'lesson')
        .maybeSingle();
      const wasAlreadyCompleted = existingCompletion !== null;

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
      queryClient.invalidateQueries({ queryKey: ['streak', userId] });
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

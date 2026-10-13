import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import { logger } from '@/lib/logger';

// Postgres unique_violation. `completed_items` carries a partial unique index
// `completed_items_user_lesson_unique` — UNIQUE (user_id, lesson_id) WHERE
// item_type = 'lesson' (backend migration 111) — so a lesson can only ever be completed
// once. We read for an existing row first, so this can only fire on a race, and a race
// means the row is there: already completed, not a failure.
const UNIQUE_VIOLATION = '23505';

interface CompleteLessonInput {
  lessonId: string;
  lessonName: string;
  description: string | null;
  withQuiz: boolean;
}

export function useCompleteLesson() {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();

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
      let wasAlreadyCompleted = existingCompletion !== null;

      const { error: progressError } = await supabase
        .from('user_lesson_progress')
        .upsert(
          { user_id: userId, lesson_id: lessonId, is_completed: true },
          { onConflict: 'user_id,lesson_id' }
        );
      if (progressError) throw progressError;

      if (!wasAlreadyCompleted) {
        // This insert is also what pays the user: an AFTER INSERT trigger on
        // completed_items awards Moosies in the same transaction (migration 111). The
        // client must never write user.moosies or moosie_awards itself.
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

        if (completedError) {
          if (completedError.code !== UNIQUE_VIOLATION) throw completedError;
          // Lost a race against another completion of this lesson. The row exists, so
          // treat it exactly like a retake: no error surfaced, same success path.
          wasAlreadyCompleted = true;
        }
      }

      return { wasAlreadyCompleted };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mlp', 'upcoming', userId] });
      queryClient.invalidateQueries({ queryKey: ['completed', userId] });
      queryClient.invalidateQueries({ queryKey: ['streak', userId] });
      // Refetch the profile so the balance the server just computed replaces whatever
      // we were showing. user.moosies is the authority — nothing here adds to it.
      queryClient.invalidateQueries({ queryKey: ['userProfile', userId] });
    },
    onError: (error, variables) => {
      logger.captureException(error, { lessonId: variables.lessonId });
    },
  });
}

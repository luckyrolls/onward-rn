import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import { triggerMlpRecompute } from '@/lib/orchestration';
import { logger } from '@/lib/logger';
import type { QuestionnaireWithQuestions } from '@/types/domain';

// TODO(v1): Replace BuildShip orchestration with a Supabase Edge Function that derives user_id
// from the JWT, so the endpoint can't be called for arbitrary user IDs.

interface FinishInput {
  questionnaireId: string;
  questionnaire: QuestionnaireWithQuestions;
  totalQuestions: number;
  selections: Record<string, string>; // questionId → answerId
}

export function useFinishQuestionnaire() {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();

  return useMutation({
    mutationFn: async (input: FinishInput) => {
      if (!userId) throw new Error('Not authenticated');

      // Check first-time completion before upserting so we don't double-award Moosies on retakes
      const { data: existingProgress } = await supabase
        .from('user_questionnaire_progress')
        .select('complete')
        .eq('user_id', userId)
        .eq('questionnaire_id', input.questionnaireId)
        .maybeSingle();
      const wasAlreadyCompleted = existingProgress?.complete === true;

      // Step 1: UPSERT user_questionnaire_progress — load-bearing
      const { error: progressError } = await supabase
        .from('user_questionnaire_progress')
        .upsert(
          {
            user_id: userId,
            questionnaire_id: input.questionnaireId,
            questions_answered: input.totalQuestions,
            complete: true,
          },
          { onConflict: 'user_id,questionnaire_id' }
        );
      if (progressError) throw progressError;

      // Step 2: Compute total score (needed for completed_items regardless of isScoreBased)
      // questionnaire_responses_tracks is a view — it auto-joins questionnaire_response with
      // completed_items on questionnaire_id where score falls in the configured range.
      // Writing the score here is what makes track assignment happen.
      const totalScore = input.questionnaire.isScoreBased
        ? input.questionnaire.questions.reduce((sum, q) => {
            const answerId = input.selections[q.questionId];
            const answer = q.answers.find(a => a.id === answerId);
            return sum + (answer?.score ?? 0);
          }, 0)
        : 0;

      // Step 3: INSERT completed_items — load-bearing
      // score drives questionnaire_responses_tracks view; null = no track effect
      const { error: completedError } = await supabase
        .from('completed_items')
        .insert({
          user_id: userId,
          item_id: input.questionnaireId,
          item_type: 'questionnaire',
          questionnaire_id: input.questionnaireId,
          lesson_id: null,
          item_name: input.questionnaire.questionnaireName ?? 'Questionnaire',
          item_description: input.questionnaire.description ?? '',
          with_quiz: input.questionnaire.withQuiz ?? false,
          score: totalScore,
        });
      if (completedError) throw completedError;

      // Step 4: Award Moosies — best-effort, first completion only
      const points = input.questionnaire.points ?? 0;
      if (!wasAlreadyCompleted && points > 0) {
        try {
          const { data: userData } = await (supabase
            .from('user')
            .select('moosies')
            .eq('id', userId)
            .single() as any);
          await (supabase
            .from('user')
            .update({ moosies: (userData?.moosies ?? 0) + points } as any)
            .eq('id', userId) as any);
          queryClient.invalidateQueries({ queryKey: ['userProfile', userId] });
        } catch (err) {
          logger.captureException(err, { userId, context: 'finishQuestionnaire:moosies' });
        }
      }

      // Step 5: triggerMlpRecompute — best-effort
      try {
        await triggerMlpRecompute(userId);
      } catch (err) {
        logger.captureException(err, { userId, questionnaireId: input.questionnaireId });
        // Don't re-throw — proceed to invalidation regardless
      }

      // Step 6: Invalidate MLP queries
      await queryClient.invalidateQueries({ queryKey: ['mlp', 'upcoming', userId] });
      await queryClient.invalidateQueries({ queryKey: ['completed', userId] });
    },
  });
}

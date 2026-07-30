import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import { triggerMlpRecompute } from '@/lib/orchestration';
import { logger } from '@/lib/logger';
import type { QuestionnaireWithQuestions } from '@/types/domain';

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

      // Step 2: Persist per-answer selections — load-bearing, BEFORE completed_items.
      // One row per ANSWERED question (absence of a row = unanswered); the ids we
      // rendered are the atom ids we write, so there is no mapping layer. A single
      // batch insert. If this fails we THROW and never write completed_items — a
      // completion carrying a score but no answer rows would silently break
      // per-answer routing later, so we fail loudly here instead.
      const answerRows = Object.entries(input.selections).map(([questionId, answerId]) => ({
        user_id: userId,
        questionnaire_id: input.questionnaireId,
        question_id: questionId,
        answer_id: answerId,
      }));
      if (answerRows.length > 0) {
        const { error: answersError } = await supabase
          .from('questionnaire_user_answers')
          .insert(answerRows);
        if (answersError) throw answersError;
      }

      // Step 3: Compute total score (needed for completed_items). Diagnostic
      // questionnaires sum the selected answers' scores — questionnaire_responses_tracks
      // is a view that auto-joins questionnaire_response with completed_items on
      // questionnaire_id where score falls in the configured range, so writing the
      // score here is what drives track assignment. Check-ins carry no summed-score
      // semantics, so they write 0.
      const totalScore = input.questionnaire.kind === 'diagnostic'
        ? input.questionnaire.questions.reduce((sum, q) => {
            const answerId = input.selections[q.questionId];
            const answer = q.answers.find(a => a.id === answerId);
            return sum + (answer?.score ?? 0);
          }, 0)
        : 0;

      // Step 4: INSERT completed_items — load-bearing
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

      // Step 5: Award Moosies — best-effort, first completion only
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

      // Step 6: triggerMlpRecompute — best-effort. Runs after the completed_items insert
      // (Step 4) so questionnaire_responses_tracks reflects the new score before recompute.
      try {
        await triggerMlpRecompute(userId);
      } catch (err) {
        logger.captureException(err, { userId, questionnaireId: input.questionnaireId });
        // Don't re-throw — proceed to invalidation regardless
      }

      // Step 7: Invalidate MLP queries
      await queryClient.invalidateQueries({ queryKey: ['mlp', 'upcoming', userId] });
      await queryClient.invalidateQueries({ queryKey: ['completed', userId] });
    },
  });
}

import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import { logger } from '@/lib/logger';

interface UpdateProgressInput {
  questionnaireId: string;
  questionsAnswered: number;
}

export function useUpdateQuestionnaireProgress() {
  const { data: userId } = useUserId();

  return useMutation({
    mutationFn: async (input: UpdateProgressInput) => {
      if (!userId) return;

      const { error } = await supabase
        .from('user_questionnaire_progress')
        .upsert(
          {
            user_id: userId,
            questionnaire_id: input.questionnaireId,
            questions_answered: input.questionsAnswered,
            complete: false,
          },
          { onConflict: 'user_id,questionnaire_id' }
        );

      if (error) throw error;
    },
    onError: (error) => {
      logger.captureException(error);
      // Fire-and-forget — do not block UI
    },
  });
}

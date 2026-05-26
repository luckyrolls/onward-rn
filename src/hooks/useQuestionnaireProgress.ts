import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import { toUserMessage } from '@/lib/errors';

export interface QuestionnaireProgress {
  questionsAnswered: number;
  complete: boolean;
}

export function useQuestionnaireProgress(questionnaireId: string) {
  const { data: userId } = useUserId();

  const query = useQuery({
    queryKey: ['questionnaire', 'progress', questionnaireId, userId],
    enabled: !!userId && !!questionnaireId,
    staleTime: 0,
    retry: 0,
    queryFn: async (): Promise<QuestionnaireProgress | null> => {
      if (!userId) return null;

      const { data, error } = await supabase
        .from('user_questionnaire_progress')
        .select('questions_answered, complete')
        .eq('user_id', userId)
        .eq('questionnaire_id', questionnaireId)
        .maybeSingle();

      if (error) throw error;
      if (!data) return null;

      const raw = data as unknown as Record<string, unknown>;
      return {
        questionsAnswered: typeof raw.questions_answered === 'number' ? raw.questions_answered : 0,
        complete: Boolean(raw.complete),
      };
    },
  });

  return { ...query, userMessage: toUserMessage(query.error) };
}

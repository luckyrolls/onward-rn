import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { QuizQuestion, QuizAnswer } from '@/types/domain';

export function useQuiz(segmentId: string) {
  return useQuery({
    queryKey: ['quiz', segmentId],
    enabled: !!segmentId,
    staleTime: 10 * 60_000,
    retry: 0,
    queryFn: async (): Promise<QuizQuestion[]> => {
      const { data, error } = await supabase
        .from('quiz_questions')
        .select('question_id, question_text, image_url, question_explanation')
        .eq('segment_id', segmentId)
        .eq('answer_status', 'approved');

      if (error) throw error;

      const questions = data ?? [];

      const result: QuizQuestion[] = await Promise.all(
        questions.map(async q => {
          const { data: ansData, error: ansError } = await supabase
            .from('quiz_answers')
            .select('id, answer_text, is_correct, response')
            .eq('question_id', q.question_id);

          if (ansError) throw ansError;

          const answers: QuizAnswer[] = (ansData ?? []).map(a => ({
            id: a.id,
            answerText: a.answer_text ?? '',
            isCorrect: a.is_correct ?? false,
            response: a.response ?? null,
          }));

          return {
            questionId: q.question_id,
            questionText: q.question_text ?? '',
            imageUrl: q.image_url ?? null,
            questionExplanation: q.question_explanation ?? null,
            answers,
          };
        })
      );

      return result;
    },
  });
}

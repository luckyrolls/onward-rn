import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { toUserMessage } from '@/lib/errors';
import type { QuestionnaireWithQuestions, QuestionnaireQuestion, QuestionnaireAnswer, QuestionnaireKind } from '@/types/domain';

export function useQuestionnaire(questionnaireId: string) {
  const query = useQuery({
    queryKey: ['questionnaire', questionnaireId],
    enabled: !!questionnaireId,
    staleTime: 10 * 60_000,
    retry: 0,
    queryFn: async (): Promise<QuestionnaireWithQuestions> => {
      // Step 1: fetch questionnaire record
      const { data: q, error: qErr } = await supabase
        .from('questionnaire')
        .select('id, questionnaire_name, description, onboarding_text, onboarding_image, kind, with_quiz, points')
        .eq('id', questionnaireId)
        .maybeSingle();

      if (qErr) throw qErr;
      if (!q) throw new Error('Questionnaire not found');

      // Step 2: fetch questions — no sequence column, sort by created_at client-side
      const { data: rawQuestions, error: qsErr } = await supabase
        .from('questionnaire_questions')
        .select('question_id, question_text, type, image_url, created_at')
        .eq('questionnaire_id', questionnaireId)
        .eq('answer_status', 'approved')
        .order('created_at', { ascending: true });

      if (qsErr) throw qsErr;

      const questionIds = (rawQuestions ?? []).map(r => r.question_id);

      // Step 3: fetch answers for those questions
      const { data: rawAnswers, error: ansErr } = questionIds.length > 0
        ? await supabase
            .from('questionnaire_answers')
            .select('id, answer_text, score, response, question_id')
            .in('question_id', questionIds)
        : { data: [], error: null };

      if (ansErr) throw ansErr;

      // Group answers by question_id
      const answersByQuestion: Record<string, QuestionnaireAnswer[]> = {};
      for (const a of rawAnswers ?? []) {
        if (!a.question_id) continue;
        if (!answersByQuestion[a.question_id]) answersByQuestion[a.question_id] = [];
        answersByQuestion[a.question_id]!.push({
          id: a.id,
          answerText: a.answer_text ?? '',
          score: a.score ?? null,
          response: a.response ?? null,
        });
      }

      // Cast to domain types, filter out questions with no answers
      const questions: QuestionnaireQuestion[] = (rawQuestions ?? [])
        .map(r => ({
          questionId: r.question_id,
          questionText: r.question_text ?? '',
          imageUrl: r.image_url ?? null,
          type: r.type ?? null,
          answers: answersByQuestion[r.question_id] ?? [],
        }))
        .filter(q => q.answers.length > 0);

      return {
        id: q.id,
        questionnaireName: q.questionnaire_name ?? '',
        description: q.description ?? null,
        onboardingText: q.onboarding_text ?? null,
        onboardingImage: q.onboarding_image ?? null,
        // kind is authored by the CMS as 'diagnostic' | 'checkin'; default to
        // 'diagnostic' so an unexpected/null value preserves scoring behavior.
        kind: (q.kind === 'checkin' ? 'checkin' : 'diagnostic') as QuestionnaireKind,
        withQuiz: q.with_quiz ?? false,
        points: (q as any).points ?? 0,
        questions,
      };
    },
  });

  return { ...query, userMessage: toUserMessage(query.error) };
}

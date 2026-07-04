import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { DemographicQuestion } from '@/types/domain';

interface AnswerRow {
  id: string;
  display_text: string;
  sort_order: number;
}

interface QuestionRow {
  id: string;
  question_key: string;
  prompt_text: string;
  help_text: string | null;
  sort_order: number;
  demographic_answers: AnswerRow[];
}

/**
 * Demographic onboarding questions + their answer options, fetched live so the
 * onboarding flow is data-driven — adding/removing a question is a DB change,
 * not an app change. Answers are referenced by stable UUID, never by text.
 *
 * The demographic_* tables are new and not yet in the generated database.types,
 * so the client is cast at this boundary (same pattern as useUserProfile).
 */
export function useDemographicQuestions() {
  return useQuery({
    queryKey: ['demographicQuestions'],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<DemographicQuestion[]> => {
      const { data, error } = await (supabase as any)
        .from('demographic_questions')
        .select(
          `
          id, question_key, prompt_text, help_text, sort_order,
          demographic_answers:demographic_answers(id, display_text, sort_order, is_active)
        `
        )
        .eq('is_active', true)
        .eq('demographic_answers.is_active', true)
        .order('sort_order', { ascending: true })
        .order('sort_order', { referencedTable: 'demographic_answers', ascending: true });

      if (error) throw error;

      return ((data ?? []) as QuestionRow[]).map((q) => ({
        id: q.id,
        questionKey: q.question_key,
        promptText: q.prompt_text,
        helpText: q.help_text ?? null,
        sortOrder: q.sort_order,
        answers: (q.demographic_answers ?? []).map((a) => ({
          id: a.id,
          displayText: a.display_text,
          sortOrder: a.sort_order,
        })),
      }));
    },
  });
}

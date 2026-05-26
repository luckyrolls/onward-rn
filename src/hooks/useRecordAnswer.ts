import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';

// DISABLED: questionnaire_user_answers has FK constraints on question_id and answer_id pointing
// to questions_legacy / answers_legacy (migration artifacts). Until those FKs are updated to
// point at questionnaire_questions / questionnaire_answers, writes will 23503. Score is computed
// client-side from in-memory data so this table is not needed for any live flow.
// TODO(v1): Fix FK constraints in DB, then re-enable the insert below.

interface RecordAnswerInput {
  userId: string;
  questionnaireId: string;
  questionId: string;
  answerId: string;
  score: number | null;
}

export function useRecordAnswer() {
  return useMutation({
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    mutationFn: async (_input: RecordAnswerInput) => {
      // no-op until FK constraints are corrected
    },
  });
}

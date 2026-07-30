import { useMutation } from '@tanstack/react-query';

// NO-OP BY DESIGN: per-answer selections are NOT persisted here. Persistence happens
// once, at questionnaire completion, in useFinishQuestionnaire — a single batch insert
// into questionnaire_user_answers. Keeping this a no-op means an abandoned questionnaire
// routes nothing (absence of rows = incomplete), which matches the existing semantics.
// Selections are held in React state during the flow and written on Finish.
// (Historical note: this was previously blocked by legacy-table FKs on
// questionnaire_user_answers; those were removed by the check-ins foundation migration.)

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
      // no-op — see header: persistence happens in useFinishQuestionnaire
    },
  });
}

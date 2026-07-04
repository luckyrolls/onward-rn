import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import { logger } from '@/lib/logger';

interface SaveResponseInput {
  questionId: string;
  answerId: string;
}

/**
 * Records the signed-in user's choice for a single demographic question into
 * user_demographic_responses. Upserts on (user_id, question_id) — the table has
 * a UNIQUE constraint there — so re-answering replaces rather than duplicates.
 *
 * This is what drives track assignment: user_active_tracks resolves
 * user_demographic_responses → demographic_track_rules. We do NOT write the old
 * user.financials / user.parenting_status string columns anymore.
 *
 * The table is new and not yet in the generated database.types, so the client
 * is cast at this boundary (same pattern as useUserProfile).
 */
export function useSaveDemographicResponse() {
  const { data: userId } = useUserId();

  return useMutation({
    mutationFn: async ({ questionId, answerId }: SaveResponseInput) => {
      if (!userId) throw new Error('Not authenticated');

      const { error } = await (supabase as any)
        .from('user_demographic_responses')
        .upsert(
          { user_id: userId, question_id: questionId, answer_id: answerId },
          { onConflict: 'user_id,question_id' }
        );

      if (error) throw error;
    },
    onError: (error, variables) => {
      logger.captureException(error, {
        userId,
        context: 'saveDemographicResponse',
        questionId: variables.questionId,
      });
    },
  });
}

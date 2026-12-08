import { useMutation, useQueryClient } from '@tanstack/react-query';
import { backendPost } from '@/lib/backend';
import { logger } from '@/lib/logger';
import { useUserId } from './useUserId';
import type { AnswerFollowupResponse, FollowupAnswer } from '@/types/domain';

interface AnswerFollowupInput {
  followupId: string;
  /** Only used to invalidate that activity's end-card state. */
  lessonId: string;
  answer: FollowupAnswer;
}

/**
 * Answers a due follow-up through `POST /activity-followups/:id/answer`
 * (api-contract §10). Own `committed` rows only.
 *
 * `did_it` resolves it to done/self and pays `activity_did_it` once — allowed even when
 * lapsed. `not_yet` increments asks and pushes `due_at` out by `followup_after_days`, and
 * is refused with `409 followup_lapsed` once the asks are spent or grace has passed.
 *
 * `awarded` in the response is the only honest figure for what the user just earned.
 */
export function useAnswerFollowup() {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();

  return useMutation({
    mutationFn: ({ followupId, answer }: AnswerFollowupInput) =>
      backendPost<AnswerFollowupResponse>(`/activity-followups/${followupId}/answer`, { answer }),

    onSuccess: (_result, { lessonId }) => {
      // The card itself: the row either leaves (did_it resolves it) or gets a new due_at.
      queryClient.invalidateQueries({ queryKey: ['followups', userId] });
      // A did_it pays, so the balance moved.
      queryClient.invalidateQueries({ queryKey: ['userProfile', userId] });
      // So reopening the activity shows the new status rather than the pre-answer one.
      queryClient.invalidateQueries({ queryKey: ['activityFollowup', userId, lessonId] });
      // A did_it is a small step, so the achievements history (kept under this key) is stale.
      queryClient.invalidateQueries({ queryKey: ['completed', userId, 'history'] });
      // The plan is deliberately NOT invalidated: a follow-up is never part of user_mlp
      // (contract invariants 1, 8), and the activity left the plan when it was completed.
    },

    onError: (error, { followupId, answer }) => {
      logger.captureException(error, { followupId, answer, context: 'answerFollowup' });
    },
  });
}

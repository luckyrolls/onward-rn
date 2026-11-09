import { useMutation, useQueryClient } from '@tanstack/react-query';
import { backendPost } from '@/lib/backend';
import { logger } from '@/lib/logger';
import { useUserId } from './useUserId';
import type { FinishActivityResponse, FinishChoice } from '@/types/domain';

interface FinishActivityInput {
  lessonId: string;
  choice: FinishChoice;
}

/**
 * Ends an ACTIVITY through `POST /activities/:lessonId/finish` (api-contract §10).
 *
 * The route owns the writes: it ensures the `completed_items` row exists and upserts
 * `user_lesson_progress` in the same transaction (migration 115, F42), then records the
 * follow-up. So an activity must NOT go through `useCompleteLesson` — a client-side
 * `completed_items` insert here would pay the wrong award and race the route.
 *
 * Repeat calls are safe and meaningful: `did_it` on a `committed` row resolves it and pays
 * `activity_did_it` exactly once (migration 115, F44); `later` / `not_for_me` on any row,
 * and anything on a `done` or `skipped` row, return the row unchanged with `awarded: 0`.
 *
 * `awarded` is the only honest source for what the user just earned. The activity's own
 * completion pays 0, so `lesson.points` would be wrong at this point.
 */
export function useFinishActivity() {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();

  return useMutation({
    mutationFn: ({ lessonId, choice }: FinishActivityInput) =>
      backendPost<FinishActivityResponse>(`/activities/${lessonId}/finish`, { choice }),

    onSuccess: (_result, { lessonId }) => {
      // The activity leaves the plan because the route wrote completed_items, which is what
      // user_mlp_not_completed anti-joins on — so the plan query has to refetch to notice.
      queryClient.invalidateQueries({ queryKey: ['mlp', 'upcoming', userId] });
      queryClient.invalidateQueries({ queryKey: ['completed', userId] });
      queryClient.invalidateQueries({ queryKey: ['streak', userId] });
      // `awarded` moved the balance, and the profile holds it.
      queryClient.invalidateQueries({ queryKey: ['userProfile', userId] });
      // So a reopen reads the new status rather than the pre-tap one.
      queryClient.invalidateQueries({ queryKey: ['activityFollowup', userId, lessonId] });
    },

    onError: (error, { lessonId, choice }) => {
      logger.captureException(error, { lessonId, choice, context: 'finishActivity' });
    },
  });
}

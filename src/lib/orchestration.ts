import { logger } from './logger';
import { markRecomputedAt } from './mlpFreshness';
import {
  backendPost,
  BackendError,
  BackendNoSessionError,
  BackendTimeoutError,
} from './backend';

interface RecomputeResponse {
  ok: boolean;
  user_id: string;
  items_written: number;
}

/**
 * Triggers a server-side MLP recompute for the signed-in user.
 *
 * Calls the moosii-cms-backend app-facing endpoint (replaces the retired BuildShip
 * webhook). The endpoint derives the user from the verified Supabase JWT — no user_id
 * is sent in the body, so a user can only ever recompute their own MLP. Synchronous:
 * the server runs the recompute and returns the result inline (no job polling).
 *
 * `userId` is used for log correlation only; the server ignores it in favour of the token.
 */
export async function triggerMlpRecompute(userId: string): Promise<void> {
  const t0 = Date.now();

  try {
    const result = await backendPost<RecomputeResponse>('/mlp/recompute', {});
    logger.info('mlp-recompute', { ms: Date.now() - t0, userId, itemsWritten: result.items_written });

    // Seed freshness on every successful recompute (onboarding, completion,
    // foreground) so the foreground staleness check doesn't double-fire.
    await markRecomputedAt(userId);
  } catch (err) {
    // Message wording and which failures get reported are unchanged from before the
    // shared helper: a timeout and a missing session are expected conditions and are not
    // reported; anything else is.
    if (err instanceof BackendTimeoutError) throw new Error('MLP recompute timed out');
    if (err instanceof BackendNoSessionError) throw new Error('No active session for MLP recompute');

    if (err instanceof BackendError) {
      const failure = new Error(`MLP recompute failed: ${err.code}`);
      logger.captureException(failure, { userId });
      throw failure;
    }

    logger.captureException(err, { userId });
    throw err;
  }
}

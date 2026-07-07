import { supabase } from './supabase';
import { logger } from './logger';
import { markRecomputedAt } from './mlpFreshness';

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
  const baseUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
  if (!baseUrl) throw new Error('EXPO_PUBLIC_BACKEND_URL not set');

  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) throw new Error('No active session for MLP recompute');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  const t0 = Date.now();

  try {
    const response = await fetch(`${baseUrl}/mlp/recompute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({}),
      signal: controller.signal,
    });

    if (!response.ok) {
      // Backend uses a standard error envelope: { error: { code, message } }
      const body = await response.json().catch(() => null);
      const code = body?.error?.code ?? `http_${response.status}`;
      throw new Error(`MLP recompute failed: ${code}`);
    }

    const result = (await response.json()) as RecomputeResponse;
    logger.info('mlp-recompute', { ms: Date.now() - t0, userId, itemsWritten: result.items_written });

    // Seed freshness on every successful recompute (onboarding, completion,
    // foreground) so the foreground staleness check doesn't double-fire.
    await markRecomputedAt(userId);
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw new Error('MLP recompute timed out');
    }
    logger.captureException(err, { userId });
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

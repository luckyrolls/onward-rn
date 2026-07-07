import * as SecureStore from 'expo-secure-store';
import { logger } from './logger';

// How long the materialized user_mlp snapshot is trusted before a return to the
// foreground triggers a fresh recompute. Recurring questionnaires become due N
// days out, but the snapshot only rebuilds on discrete triggers (onboarding,
// completion) — this bounds how stale "what's next" can get without a manual act.
export const STALE_THRESHOLD_MS = 6 * 60 * 60 * 1000; // 6 hours

// SecureStore keys allow [A-Za-z0-9._-]; user UUIDs (hyphens) are fine. Per-user
// so switching accounts never reads another user's freshness.
function keyFor(userId: string): string {
  return `mlp_last_recompute_${userId}`;
}

// Epoch ms of the last successful recompute for this user, or null if never
// recorded (callers treat null as stale). Never throws — a read failure reports
// "unknown" and the caller simply recomputes.
export async function getLastRecomputeAt(userId: string): Promise<number | null> {
  try {
    const raw = await SecureStore.getItemAsync(keyFor(userId));
    if (raw === null) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch (err) {
    logger.captureException(err, { userId, context: 'getLastRecomputeAt' });
    return null;
  }
}

// Record a successful recompute. Best-effort — a write failure only means the
// next foreground may recompute again, never a crash.
export async function markRecomputedAt(userId: string, now: number = Date.now()): Promise<void> {
  try {
    await SecureStore.setItemAsync(keyFor(userId), String(now));
  } catch (err) {
    logger.captureException(err, { userId, context: 'markRecomputedAt' });
  }
}

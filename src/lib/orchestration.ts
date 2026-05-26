import { logger } from './logger';

export async function triggerMlpRecompute(userId: string): Promise<void> {
  const url = process.env.EXPO_PUBLIC_BUILDSHIP_RECOMPUTE_URL;
  if (!url) throw new Error('EXPO_PUBLIC_BUILDSHIP_RECOMPUTE_URL not set');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  const t0 = Date.now();

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId }),
      signal: controller.signal,
    });

    logger.info('buildship-recompute', { ms: Date.now() - t0, userId });

    if (!response.ok) {
      throw new Error(`MLP recompute failed: ${response.status}`);
    }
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

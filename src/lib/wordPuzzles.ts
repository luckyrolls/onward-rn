import Constants from 'expo-constants';
import { parseWordTolerant, type WordPuzzle } from '@/vendor/moosii-games/core';
import bundled from '@/content/word-puzzles.json';

/**
 * TRIAL ONLY: Word of the Day from sample puzzles bundled with the app (copied from the
 * moosii-games fixtures/word/ folder). Real puzzles will come from the backend, tied to lessons
 * the person has completed. Until then the "open lesson" link is hidden, because these samples
 * point at placeholder lessons.
 */

/** The app variant is the puzzle domain: "moosii" or "financial". */
function appDomain(): string {
  const variant = (Constants.expoConfig?.extra as { appVariant?: unknown } | undefined)?.appVariant;
  return typeof variant === 'string' ? variant : 'moosii';
}

let pool: WordPuzzle[] | null = null;

/** Valid puzzles for this app's domain, in a fixed order (by puzzle_id). */
function puzzlePool(): WordPuzzle[] {
  if (pool) return pool;
  const domain = appDomain();
  pool = (bundled as unknown[])
    .map((raw) => parseWordTolerant(raw))
    .flatMap((r) => (r.ok && r.puzzle.domain === domain ? [r.puzzle] : []))
    .sort((a, b) => (a.puzzle_id < b.puzzle_id ? -1 : a.puzzle_id > b.puzzle_id ? 1 : 0));
  return pool;
}

/** Whole days from 1970-01-01 to a YYYY-MM-DD date, ignoring time zones. */
function dayNumber(date: string): number {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

/**
 * The puzzle for a local date: the pool in puzzle_id order, stepping one puzzle per day, so the
 * same date always gives the same word and the pool repeats every N days (N = pool size).
 */
export function wordPuzzleFor(date: string): WordPuzzle | null {
  const list = puzzlePool();
  if (list.length === 0) return null;
  return list[dayNumber(date) % list.length] ?? null;
}

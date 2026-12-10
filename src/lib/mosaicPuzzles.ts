import { MOSAIC_DIFFICULTIES, parseMosaicTolerant, type MosaicDifficulty, type MosaicPuzzle } from '@/vendor/moosii-games/core';
import bundled from '@/content/mosaic-puzzles.json';

/**
 * Mosaic puzzles bundled with the app until the backend serves them, the same way Sudoku's are.
 * Generated ahead of time by moosii-games (`npm run make:mosaic -- --from <date> --days <n>
 * --json <this file>`): three levels a day, the same puzzle for everyone. The app never
 * generates one. Each is validated as it is opened.
 */
const byId = new Map<string, unknown>(
  (bundled as unknown[]).map((p) => [String((p as { puzzle_id?: unknown }).puzzle_id), p]),
);

export type MosaicLookup = { ok: true; puzzle: MosaicPuzzle } | { ok: false; reason: 'none_for_date' | 'invalid' };

export function mosaicFor(date: string, difficulty: MosaicDifficulty): MosaicLookup {
  const raw = byId.get(`mosaic-${date}-${difficulty}`);
  if (raw === undefined) return { ok: false, reason: 'none_for_date' };
  const parsed = parseMosaicTolerant(raw);
  return parsed.ok ? { ok: true, puzzle: parsed.puzzle } : { ok: false, reason: 'invalid' };
}

/** Which levels have a bundled puzzle for this date. */
export function mosaicDifficultiesFor(date: string): MosaicDifficulty[] {
  return MOSAIC_DIFFICULTIES.filter((d) => byId.has(`mosaic-${date}-${d}`));
}

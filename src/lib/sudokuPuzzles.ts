import { parseSudokuTolerant, SUDOKU_DIFFICULTIES, type SudokuDifficulty, type SudokuPuzzle } from '@/vendor/moosii-games/core';
import bundled from '@/content/sudoku-puzzles.json';

/**
 * Sudoku puzzles bundled with the app until the backend serves them. Generated ahead of time
 * by moosii-games (`npm run make:sudoku -- --from <date> --days <n> --json <this file>`); every
 * player gets the same puzzle for a date and difficulty. Each is validated as it is opened.
 */
const byId = new Map<string, unknown>(
  (bundled as unknown[]).map((p) => [String((p as { puzzle_id?: unknown }).puzzle_id), p]),
);

export type SudokuLookup = { ok: true; puzzle: SudokuPuzzle } | { ok: false; reason: 'none_for_date' | 'invalid' };

export function sudokuFor(date: string, difficulty: SudokuDifficulty): SudokuLookup {
  const raw = byId.get(`sudoku-${date}-${difficulty}`);
  if (raw === undefined) return { ok: false, reason: 'none_for_date' };
  const parsed = parseSudokuTolerant(raw);
  return parsed.ok ? { ok: true, puzzle: parsed.puzzle } : { ok: false, reason: 'invalid' };
}

/** Which difficulties have a bundled puzzle for this date. */
export function sudokuDifficultiesFor(date: string): SudokuDifficulty[] {
  return SUDOKU_DIFFICULTIES.filter((d) => byId.has(`sudoku-${date}-${d}`));
}
